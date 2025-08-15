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

import { Workspace, WorkspaceVisibility, WorkspaceStatus } from './entities/workspace.entity';
import { User, UserRole } from '../users/entities/user.entity';
import { CreateWorkspaceDto } from './dto/create-workspace.dto';
import { UpdateWorkspaceDto } from './dto/update-workspace.dto';
import { AddMemberDto } from './dto/add-member.dto';
import { RemoveMemberDto } from './dto/remove-member.dto';
import { UsersService } from '../users/users.service';

@Injectable()
export class WorkspacesService {
  constructor(
    @InjectRepository(Workspace)
    private readonly workspaceRepository: Repository<Workspace>,
    private readonly usersService: UsersService,
  ) {}

  async create(createWorkspaceDto: CreateWorkspaceDto, owner: User): Promise<Workspace> {
    const { name, description, visibility } = createWorkspaceDto;

    // Generate slug from name
    const baseSlug = slugify(name, { lower: true, strict: true });
    let slug = baseSlug;
    let counter = 1;

    // Ensure slug uniqueness
    while (await this.findBySlug(slug)) {
      slug = `${baseSlug}-${counter}`;
      counter++;
    }

    const workspace = this.workspaceRepository.create({
      ...createWorkspaceDto,
      slug,
      owner,
      ownerId: owner.id,
    });

    return this.workspaceRepository.save(workspace);
  }

  async findAll(user: User): Promise<Workspace[]> {
    const queryBuilder = this.workspaceRepository
      .createQueryBuilder('workspace')
      .leftJoinAndSelect('workspace.owner', 'owner')
      .leftJoinAndSelect('workspace.members', 'members');

    // Show public workspaces and user's own workspaces
    queryBuilder.where(
      'workspace.visibility = :public OR workspace.ownerId = :userId',
      { public: WorkspaceVisibility.PUBLIC, userId: user.id }
    );

    // Also show workspaces where user is a member
    queryBuilder.orWhere('members.id = :userId', { userId: user.id });

    // Only show active workspaces
    queryBuilder.andWhere('workspace.status = :status', { status: WorkspaceStatus.ACTIVE });

    return queryBuilder.getMany();
  }

  async findOne(id: string, user: User): Promise<Workspace> {
    const workspace = await this.workspaceRepository.findOne({
      where: { id },
      relations: ['owner', 'members', 'pages'],
    });

    if (!workspace) {
      throw new NotFoundException(`Workspace with ID ${id} not found`);
    }

    if (!workspace.canUserAccess(user)) {
      throw new ForbiddenException('You do not have access to this workspace');
    }

    return workspace;
  }

  async findBySlug(slug: string): Promise<Workspace | null> {
    return this.workspaceRepository.findOne({
      where: { slug },
      relations: ['owner', 'members'],
    });
  }

  async findBySlugWithAccess(slug: string, user: User): Promise<Workspace> {
    const workspace = await this.findBySlug(slug);

    if (!workspace) {
      throw new NotFoundException(`Workspace with slug ${slug} not found`);
    }

    if (!workspace.canUserAccess(user)) {
      throw new ForbiddenException('You do not have access to this workspace');
    }

    return workspace;
  }

  async update(id: string, updateWorkspaceDto: UpdateWorkspaceDto, user: User): Promise<Workspace> {
    const workspace = await this.findOne(id, user);

    if (!workspace.canUserManage(user)) {
      throw new ForbiddenException('You can only manage workspaces you own');
    }

    // Handle slug update if name is being changed
    if (updateWorkspaceDto.name && updateWorkspaceDto.name !== workspace.name) {
      const baseSlug = slugify(updateWorkspaceDto.name, { lower: true, strict: true });
      let slug = baseSlug;
      let counter = 1;

      while (await this.findBySlug(slug)) {
        const existingWorkspace = await this.findBySlug(slug);
        if (existingWorkspace && existingWorkspace.id !== id) {
          slug = `${baseSlug}-${counter}`;
          counter++;
        } else {
          break;
        }
      }

      updateWorkspaceDto.slug = slug;
    }

    Object.assign(workspace, updateWorkspaceDto);
    return this.workspaceRepository.save(workspace);
  }

  async remove(id: string, user: User): Promise<void> {
    const workspace = await this.findOne(id, user);

    if (!workspace.canUserManage(user)) {
      throw new ForbiddenException('You can only delete workspaces you own');
    }

    // Soft delete by setting status to DELETED
    workspace.status = WorkspaceStatus.DELETED;
    await this.workspaceRepository.save(workspace);
  }

  async archive(id: string, user: User): Promise<Workspace> {
    const workspace = await this.findOne(id, user);

    if (!workspace.canUserManage(user)) {
      throw new ForbiddenException('You can only archive workspaces you own');
    }

    workspace.status = WorkspaceStatus.ARCHIVED;
    return this.workspaceRepository.save(workspace);
  }

  async restore(id: string, user: User): Promise<Workspace> {
    const workspace = await this.workspaceRepository.findOne({
      where: { id },
      relations: ['owner', 'members'],
    });

    if (!workspace) {
      throw new NotFoundException(`Workspace with ID ${id} not found`);
    }

    if (!workspace.canUserManage(user)) {
      throw new ForbiddenException('You can only restore workspaces you own');
    }

    workspace.status = WorkspaceStatus.ACTIVE;
    return this.workspaceRepository.save(workspace);
  }

  async addMember(id: string, addMemberDto: AddMemberDto, user: User): Promise<Workspace> {
    const workspace = await this.findOne(id, user);

    if (!workspace.canUserManage(user)) {
      throw new ForbiddenException('You can only add members to workspaces you own');
    }

    const member = await this.usersService.findByEmail(addMemberDto.email);
    if (!member) {
      throw new NotFoundException('User not found');
    }

    if (member.id === workspace.ownerId) {
      throw new BadRequestException('Cannot add workspace owner as a member');
    }

    // Check if user is already a member
    const isAlreadyMember = workspace.members?.some(m => m.id === member.id);
    if (isAlreadyMember) {
      throw new ConflictException('User is already a member of this workspace');
    }

    workspace.members = [...(workspace.members || []), member];
    workspace.memberCount = workspace.members.length;

    return this.workspaceRepository.save(workspace);
  }

  async removeMember(id: string, removeMemberDto: RemoveMemberDto, user: User): Promise<Workspace> {
    const workspace = await this.findOne(id, user);

    if (!workspace.canUserManage(user)) {
      throw new ForbiddenException('You can only remove members from workspaces you own');
    }

    const member = await this.usersService.findOne(removeMemberDto.userId);
    if (!member) {
      throw new NotFoundException('User not found');
    }

    if (member.id === workspace.ownerId) {
      throw new BadRequestException('Cannot remove workspace owner');
    }

    // Remove member
    workspace.members = workspace.members?.filter(m => m.id !== member.id) || [];
    workspace.memberCount = workspace.members.length;

    return this.workspaceRepository.save(workspace);
  }

  async getMembers(id: string, user: User): Promise<User[]> {
    const workspace = await this.findOne(id, user);
    return workspace.members || [];
  }

  async searchWorkspaces(query: string, user: User): Promise<Workspace[]> {
    const queryBuilder = this.workspaceRepository
      .createQueryBuilder('workspace')
      .leftJoinAndSelect('workspace.owner', 'owner')
      .leftJoinAndSelect('workspace.members', 'members')
      .where('workspace.name ILIKE :query OR workspace.description ILIKE :query', {
        query: `%${query}%`,
      })
      .andWhere('workspace.status = :status', { status: WorkspaceStatus.ACTIVE });

    // Show public workspaces and user's own workspaces
    queryBuilder.andWhere(
      'workspace.visibility = :public OR workspace.ownerId = :userId OR members.id = :userId',
      { public: WorkspaceVisibility.PUBLIC, userId: user.id }
    );

    return queryBuilder.getMany();
  }

  async getUserWorkspaces(user: User): Promise<{ owned: Workspace[]; member: Workspace[] }> {
    const owned = await this.workspaceRepository.find({
      where: { ownerId: user.id, status: WorkspaceStatus.ACTIVE },
      relations: ['owner', 'members'],
      order: { updatedAt: 'DESC' },
    });

    const member = await this.workspaceRepository
      .createQueryBuilder('workspace')
      .leftJoinAndSelect('workspace.owner', 'owner')
      .leftJoinAndSelect('workspace.members', 'members')
      .where('members.id = :userId', { userId: user.id })
      .andWhere('workspace.status = :status', { status: WorkspaceStatus.ACTIVE })
      .andWhere('workspace.ownerId != :userId', { userId: user.id })
      .orderBy('workspace.updatedAt', 'DESC')
      .getMany();

    return { owned, member };
  }

  async incrementViewCount(id: string): Promise<void> {
    await this.workspaceRepository.increment({ id }, 'viewCount', 1);
  }

  async updatePageCount(id: string): Promise<void> {
    const workspace = await this.workspaceRepository.findOne({
      where: { id },
      relations: ['pages'],
    });

    if (workspace) {
      workspace.pageCount = workspace.pages?.length || 0;
      await this.workspaceRepository.save(workspace);
    }
  }

  async getPublicWorkspaces(): Promise<Workspace[]> {
    return this.workspaceRepository.find({
      where: {
        visibility: WorkspaceVisibility.PUBLIC,
        status: WorkspaceStatus.ACTIVE,
      },
      relations: ['owner'],
      order: { viewCount: 'DESC' },
      take: 10,
    });
  }

  async getWorkspaceStats(id: string, user: User): Promise<any> {
    const workspace = await this.findOne(id, user);

    // Get basic stats
    const stats = {
      totalPages: workspace.pageCount,
      totalMembers: workspace.memberCount,
      totalViews: workspace.viewCount,
      createdAt: workspace.createdAt,
      lastUpdated: workspace.updatedAt,
    };

    return stats;
  }
} 