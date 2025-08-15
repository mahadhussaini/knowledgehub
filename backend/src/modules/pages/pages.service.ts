import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as slugify from 'slugify';

import { Page, PageType, PageStatus } from './entities/page.entity';
import { User } from '../users/entities/user.entity';
import { Workspace } from '../workspaces/entities/workspace.entity';
import { CreatePageDto } from './dto/create-page.dto';
import { UpdatePageDto } from './dto/update-page.dto';
import { UsersService } from '../users/users.service';
import { WorkspacesService } from '../workspaces/workspaces.service';
import { RevisionsService } from '../revisions/revisions.service';

@Injectable()
export class PagesService {
  constructor(
    @InjectRepository(Page)
    private readonly pageRepository: Repository<Page>,
    private readonly usersService: UsersService,
    private readonly workspacesService: WorkspacesService,
    private readonly revisionsService: RevisionsService,
  ) {}

  async create(createPageDto: CreatePageDto, author: User): Promise<Page> {
    const { title, workspaceId, content, type, excerpt } = createPageDto;

    // Verify workspace access
    const workspace = await this.workspacesService.findOne(workspaceId, author);
    if (!workspace.canUserEdit(author)) {
      throw new ForbiddenException('You do not have permission to create pages in this workspace');
    }

    // Generate slug from title
    const baseSlug = slugify(title, { lower: true, strict: true });
    let slug = baseSlug;
    let counter = 1;

    // Ensure slug uniqueness within the workspace
    while (await this.findBySlugInWorkspace(slug, workspaceId)) {
      slug = `${baseSlug}-${counter}`;
      counter++;
    }

    const page = this.pageRepository.create({
      ...createPageDto,
      slug,
      author,
      authorId: author.id,
      workspace,
      workspaceId,
      lastEditor: author,
      lastEditorId: author.id,
      version: 1,
    });

    const savedPage = await this.pageRepository.save(page);

    // Record initial revision
    await this.revisionsService.recordRevision(savedPage, author);

    // Update workspace page count
    await this.workspacesService.updatePageCount(workspaceId);

    return savedPage;
  }

  async findAll(user: User, workspaceId?: string): Promise<Page[]> {
    const queryBuilder = this.pageRepository
      .createQueryBuilder('page')
      .leftJoinAndSelect('page.author', 'author')
      .leftJoinAndSelect('page.lastEditor', 'lastEditor')
      .leftJoinAndSelect('page.workspace', 'workspace')
      .leftJoinAndSelect('workspace.owner', 'workspaceOwner')
      .leftJoinAndSelect('workspace.members', 'workspaceMembers');

    if (workspaceId) {
      // Get pages from specific workspace
      const workspace = await this.workspacesService.findOne(workspaceId, user);
      queryBuilder.where('page.workspaceId = :workspaceId', { workspaceId });
    } else {
      // Get pages from all accessible workspaces
      const accessibleWorkspaces = await this.workspacesService.findAll(user);
      const workspaceIds = accessibleWorkspaces.map(w => w.id);
      
      if (workspaceIds.length === 0) {
        return [];
      }
      
      queryBuilder.where('page.workspaceId IN (:...workspaceIds)', { workspaceIds });
    }

    // Only show published pages or drafts by the user
    queryBuilder.andWhere(
      '(page.status = :published OR (page.status = :draft AND page.authorId = :userId))',
      { published: PageStatus.PUBLISHED, draft: PageStatus.DRAFT, userId: user.id }
    );

    return queryBuilder
      .orderBy('page.isPinned', 'DESC')
      .addOrderBy('page.updatedAt', 'DESC')
      .getMany();
  }

  async findOne(id: string, user: User): Promise<Page> {
    const page = await this.pageRepository.findOne({
      where: { id },
      relations: ['author', 'lastEditor', 'workspace', 'workspace.owner', 'workspace.members', 'comments'],
    });

    if (!page) {
      throw new NotFoundException(`Page with ID ${id} not found`);
    }

    if (!page.canUserAccess(user)) {
      throw new ForbiddenException('You do not have access to this page');
    }

    return page;
  }

  async findBySlug(slug: string, workspaceId: string, user: User): Promise<Page> {
    const page = await this.pageRepository.findOne({
      where: { slug, workspaceId },
      relations: ['author', 'lastEditor', 'workspace', 'workspace.owner', 'workspace.members'],
    });

    if (!page) {
      throw new NotFoundException(`Page with slug ${slug} not found`);
    }

    if (!page.canUserAccess(user)) {
      throw new ForbiddenException('You do not have access to this page');
    }

    return page;
  }

  async findBySlugInWorkspace(slug: string, workspaceId: string): Promise<Page | null> {
    return this.pageRepository.findOne({
      where: { slug, workspaceId },
    });
  }

  async update(id: string, updatePageDto: UpdatePageDto, user: User): Promise<Page> {
    const page = await this.findOne(id, user);

    if (!page.canUserEdit(user)) {
      throw new ForbiddenException('You do not have permission to edit this page');
    }

    // Handle slug update if title is being changed
    if (updatePageDto.title && updatePageDto.title !== page.title) {
      const baseSlug = slugify(updatePageDto.title, { lower: true, strict: true });
      let slug = baseSlug;
      let counter = 1;

      while (await this.findBySlugInWorkspace(slug, page.workspaceId)) {
        const existingPage = await this.findBySlugInWorkspace(slug, page.workspaceId);
        if (existingPage && existingPage.id !== id) {
          slug = `${baseSlug}-${counter}`;
          counter++;
        } else {
          break;
        }
      }

      updatePageDto.slug = slug;
    }

    // Increment version if content is being updated
    if (updatePageDto.content && updatePageDto.content !== page.content) {
      updatePageDto.version = page.version + 1;
      updatePageDto.lastEditedAt = new Date();
      updatePageDto.lastEditor = user;
      updatePageDto.lastEditorId = user.id;
    }

    Object.assign(page, updatePageDto);
    const updated = await this.pageRepository.save(page);
    // Record revision on update
    await this.revisionsService.recordRevision(updated, user);
    return updated;
  }

  async remove(id: string, user: User): Promise<void> {
    const page = await this.findOne(id, user);

    if (!page.canUserDelete(user)) {
      throw new ForbiddenException('You do not have permission to delete this page');
    }

    // Soft delete by setting status to DELETED
    page.status = PageStatus.DELETED;
    await this.pageRepository.save(page);

    // Update workspace page count
    await this.workspacesService.updatePageCount(page.workspaceId);
  }

  async publish(id: string, user: User): Promise<Page> {
    const page = await this.findOne(id, user);

    if (!page.canUserEdit(user)) {
      throw new ForbiddenException('You do not have permission to publish this page');
    }

    page.status = PageStatus.PUBLISHED;
    page.publishedAt = new Date();
    page.version = page.version + 1;
    page.lastEditedAt = new Date();
    page.lastEditor = user;
    page.lastEditorId = user.id;

    const updated = await this.pageRepository.save(page);
    await this.revisionsService.recordRevision(updated, user);
    return updated;
  }

  async unpublish(id: string, user: User): Promise<Page> {
    const page = await this.findOne(id, user);

    if (!page.canUserEdit(user)) {
      throw new ForbiddenException('You do not have permission to unpublish this page');
    }

    page.status = PageStatus.DRAFT;
    page.publishedAt = null;
    page.version = page.version + 1;
    page.lastEditedAt = new Date();
    page.lastEditor = user;
    page.lastEditorId = user.id;

    const updated = await this.pageRepository.save(page);
    await this.revisionsService.recordRevision(updated, user);
    return updated;
  }

  async archive(id: string, user: User): Promise<Page> {
    const page = await this.findOne(id, user);

    if (!page.canUserEdit(user)) {
      throw new ForbiddenException('You do not have permission to archive this page');
    }

    page.status = PageStatus.ARCHIVED;
    page.version = page.version + 1;
    page.lastEditedAt = new Date();
    page.lastEditor = user;
    page.lastEditorId = user.id;

    const updated = await this.pageRepository.save(page);
    await this.revisionsService.recordRevision(updated, user);
    return updated;
  }

  async restore(id: string, user: User): Promise<Page> {
    const page = await this.pageRepository.findOne({
      where: { id },
      relations: ['author', 'lastEditor', 'workspace', 'workspace.owner', 'workspace.members'],
    });

    if (!page) {
      throw new NotFoundException(`Page with ID ${id} not found`);
    }

    if (!page.canUserEdit(user)) {
      throw new ForbiddenException('You do not have permission to restore this page');
    }

    page.status = PageStatus.DRAFT;
    page.version = page.version + 1;
    page.lastEditedAt = new Date();
    page.lastEditor = user;
    page.lastEditorId = user.id;

    const updated = await this.pageRepository.save(page);
    await this.revisionsService.recordRevision(updated, user);
    return updated;
  }

  async togglePin(id: string, user: User): Promise<Page> {
    const page = await this.findOne(id, user);

    if (!page.canUserEdit(user)) {
      throw new ForbiddenException('You do not have permission to pin/unpin this page');
    }

    page.isPinned = !page.isPinned;
    const updated = await this.pageRepository.save(page);
    // No revision required for pin toggle
    return updated;
  }

  async incrementViewCount(id: string): Promise<void> {
    await this.pageRepository.increment({ id }, 'viewCount', 1);
  }

  async incrementLikeCount(id: string): Promise<void> {
    await this.pageRepository.increment({ id }, 'likeCount', 1);
  }

  async decrementLikeCount(id: string): Promise<void> {
    await this.pageRepository.decrement({ id }, 'likeCount', 1);
  }

  async searchPages(query: string, user: User, workspaceId?: string): Promise<Page[]> {
    const queryBuilder = this.pageRepository
      .createQueryBuilder('page')
      .leftJoinAndSelect('page.author', 'author')
      .leftJoinAndSelect('page.lastEditor', 'lastEditor')
      .leftJoinAndSelect('page.workspace', 'workspace')
      .leftJoinAndSelect('workspace.owner', 'workspaceOwner')
      .leftJoinAndSelect('workspace.members', 'workspaceMembers')
      .where(
        'page.title ILIKE :query OR page.content ILIKE :query OR page.excerpt ILIKE :query',
        { query: `%${query}%` }
      )
      .andWhere('page.status = :status', { status: PageStatus.PUBLISHED });

    if (workspaceId) {
      // Search in specific workspace
      const workspace = await this.workspacesService.findOne(workspaceId, user);
      queryBuilder.andWhere('page.workspaceId = :workspaceId', { workspaceId });
    } else {
      // Search in all accessible workspaces
      const accessibleWorkspaces = await this.workspacesService.findAll(user);
      const workspaceIds = accessibleWorkspaces.map(w => w.id);
      
      if (workspaceIds.length === 0) {
        return [];
      }
      
      queryBuilder.andWhere('page.workspaceId IN (:...workspaceIds)', { workspaceIds });
    }

    return queryBuilder
      .orderBy('page.updatedAt', 'DESC')
      .getMany();
  }

  async getRecentPages(user: User, limit: number = 10): Promise<Page[]> {
    const accessibleWorkspaces = await this.workspacesService.findAll(user);
    const workspaceIds = accessibleWorkspaces.map(w => w.id);
    
    if (workspaceIds.length === 0) {
      return [];
    }

    return this.pageRepository
      .createQueryBuilder('page')
      .leftJoinAndSelect('page.author', 'author')
      .leftJoinAndSelect('page.workspace', 'workspace')
      .where('page.workspaceId IN (:...workspaceIds)', { workspaceIds })
      .andWhere('page.status = :status', { status: PageStatus.PUBLISHED })
      .orderBy('page.updatedAt', 'DESC')
      .limit(limit)
      .getMany();
  }

  async getPopularPages(user: User, limit: number = 10): Promise<Page[]> {
    const accessibleWorkspaces = await this.workspacesService.findAll(user);
    const workspaceIds = accessibleWorkspaces.map(w => w.id);
    
    if (workspaceIds.length === 0) {
      return [];
    }

    return this.pageRepository
      .createQueryBuilder('page')
      .leftJoinAndSelect('page.author', 'author')
      .leftJoinAndSelect('page.workspace', 'workspace')
      .where('page.workspaceId IN (:...workspaceIds)', { workspaceIds })
      .andWhere('page.status = :status', { status: PageStatus.PUBLISHED })
      .orderBy('page.viewCount', 'DESC')
      .addOrderBy('page.likeCount', 'DESC')
      .limit(limit)
      .getMany();
  }

  async getUserPages(userId: string, user: User): Promise<Page[]> {
    // Check if requesting own pages or if user has admin access
    if (userId !== user.id && user.role !== 'ADMIN') {
      throw new ForbiddenException('You can only view your own pages');
    }

    return this.pageRepository.find({
      where: { authorId: userId },
      relations: ['author', 'lastEditor', 'workspace'],
      order: { updatedAt: 'DESC' },
    });
  }

  async getPageStats(id: string, user: User): Promise<any> {
    const page = await this.findOne(id, user);

    const stats = {
      viewCount: page.viewCount,
      likeCount: page.likeCount,
      commentCount: page.commentCount,
      wordCount: page.wordCount,
      readingTime: page.readingTime,
      version: page.version,
      createdAt: page.createdAt,
      lastEditedAt: page.lastEditedAt,
      publishedAt: page.publishedAt,
    };

    return stats;
  }

  async duplicatePage(id: string, user: User, newWorkspaceId?: string): Promise<Page> {
    const originalPage = await this.findOne(id, user);

    if (!originalPage.canUserAccess(user)) {
      throw new ForbiddenException('You do not have access to duplicate this page');
    }

    const workspaceId = newWorkspaceId || originalPage.workspaceId;
    const workspace = await this.workspacesService.findOne(workspaceId, user);

    if (!workspace.canUserEdit(user)) {
      throw new ForbiddenException('You do not have permission to create pages in this workspace');
    }

    // Generate new title and slug
    const newTitle = `${originalPage.title} (Copy)`;
    const baseSlug = slugify(newTitle, { lower: true, strict: true });
    let slug = baseSlug;
    let counter = 1;

    while (await this.findBySlugInWorkspace(slug, workspaceId)) {
      slug = `${baseSlug}-${counter}`;
      counter++;
    }

    const newPage = this.pageRepository.create({
      title: newTitle,
      slug,
      content: originalPage.content,
      excerpt: originalPage.excerpt,
      type: originalPage.type,
      metadata: originalPage.metadata,
      workspaceId,
      workspace,
      author: user,
      authorId: user.id,
      lastEditor: user,
      lastEditorId: user.id,
      status: PageStatus.DRAFT,
      version: 1,
    });

    const savedPage = await this.pageRepository.save(newPage);

    // Update workspace page count
    await this.workspacesService.updatePageCount(workspaceId);

    // Record revision for duplicated page initial state
    await this.revisionsService.recordRevision(savedPage, user);

    return savedPage;
  }
} 