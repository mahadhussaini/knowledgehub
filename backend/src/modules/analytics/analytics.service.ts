import { Injectable, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';

import { User } from '../users/entities/user.entity';
import { Workspace, WorkspaceStatus, WorkspaceVisibility } from '../workspaces/entities/workspace.entity';
import { Page, PageStatus } from '../pages/entities/page.entity';
import { Comment, CommentStatus } from '../comments/entities/comment.entity';
import { UsersService } from '../users/users.service';
import { WorkspacesService } from '../workspaces/workspaces.service';
import { PagesService } from '../pages/pages.service';

@Injectable()
export class AnalyticsService {
  constructor(
    @InjectRepository(User) private readonly userRepository: Repository<User>,
    @InjectRepository(Workspace) private readonly workspaceRepository: Repository<Workspace>,
    @InjectRepository(Page) private readonly pageRepository: Repository<Page>,
    @InjectRepository(Comment) private readonly commentRepository: Repository<Comment>,
    private readonly usersService: UsersService,
    private readonly workspacesService: WorkspacesService,
    private readonly pagesService: PagesService,
  ) {}

  async getOverview(user: User): Promise<any> {
    const accessibleWorkspaces = await this.workspacesService.findAll(user);
    const workspaceIds = accessibleWorkspaces.map(w => w.id);

    if (workspaceIds.length === 0) {
      return {
        totals: {
          usersActive: 0,
          workspaces: 0,
          pages: 0,
          comments: 0,
        },
        topPages: [],
        topWorkspaces: [],
        recentActiveUsers: [],
      };
    }

    const [usersActive, pagesCount, commentsCount, topPages, topWorkspaces, recentActiveUsers] = await Promise.all([
      this.userRepository.count({ where: { status: 'ACTIVE' as any } }),
      this.pageRepository.count({ where: { workspaceId: In(workspaceIds), status: PageStatus.PUBLISHED } }),
      this.commentRepository
        .createQueryBuilder('comment')
        .leftJoin('comment.page', 'page')
        .where('page.workspaceId IN (:...workspaceIds)', { workspaceIds })
        .andWhere('comment.status = :status', { status: CommentStatus.ACTIVE })
        .getCount(),
      this.pageRepository.find({
        where: { workspaceId: In(workspaceIds), status: PageStatus.PUBLISHED },
        order: { viewCount: 'DESC', likeCount: 'DESC' },
        take: 10,
        relations: ['author', 'workspace'],
      }),
      this.workspaceRepository.find({
        where: { id: In(workspaceIds), status: WorkspaceStatus.ACTIVE },
        order: { viewCount: 'DESC' },
        take: 10,
        relations: ['owner'],
      }),
      this.userRepository.find({
        where: { status: 'ACTIVE' as any },
        order: { lastLoginAt: 'DESC' },
        take: 10,
      }),
    ]);

    return {
      totals: {
        usersActive,
        workspaces: accessibleWorkspaces.length,
        pages: pagesCount,
        comments: commentsCount,
      },
      topPages,
      topWorkspaces,
      recentActiveUsers,
    };
  }

  async getWorkspaceAnalytics(workspaceId: string, user: User): Promise<any> {
    const workspace = await this.workspacesService.findOne(workspaceId, user);

    const [pages, commentsCount] = await Promise.all([
      this.pageRepository.find({
        where: { workspaceId: workspace.id, status: PageStatus.PUBLISHED },
        order: { updatedAt: 'DESC' },
        take: 20,
        relations: ['author'],
      }),
      this.commentRepository
        .createQueryBuilder('comment')
        .leftJoin('comment.page', 'page')
        .where('page.workspaceId = :workspaceId', { workspaceId: workspace.id })
        .andWhere('comment.status = :status', { status: CommentStatus.ACTIVE })
        .getCount(),
    ]);

    const topPages = await this.pageRepository.find({
      where: { workspaceId: workspace.id, status: PageStatus.PUBLISHED },
      order: { viewCount: 'DESC', likeCount: 'DESC' },
      take: 10,
      relations: ['author'],
    });

    const activeMembers = (workspace.members || [])
      .sort((a, b) => (b.lastLoginAt?.getTime() || 0) - (a.lastLoginAt?.getTime() || 0))
      .slice(0, 10);

    return {
      id: workspace.id,
      name: workspace.name,
      slug: workspace.slug,
      viewCount: workspace.viewCount,
      pageCount: workspace.pageCount,
      memberCount: workspace.memberCount,
      commentsCount,
      recentPages: pages,
      topPages,
      activeMembers,
      createdAt: workspace.createdAt,
      updatedAt: workspace.updatedAt,
    };
  }

  async getPageAnalytics(pageId: string, user: User): Promise<any> {
    const page = await this.pagesService.findOne(pageId, user);

    return {
      id: page.id,
      title: page.title,
      slug: page.slug,
      status: page.status,
      viewCount: page.viewCount,
      likeCount: page.likeCount,
      commentCount: page.commentCount,
      wordCount: page.wordCount,
      readingTime: page.readingTime,
      version: page.version,
      createdAt: page.createdAt,
      lastEditedAt: page.lastEditedAt,
      publishedAt: page.publishedAt,
      author: page.author,
      workspace: page.workspace,
    };
  }

  async getTopPages(user: User, limit: number = 10): Promise<Page[]> {
    const accessibleWorkspaces = await this.workspacesService.findAll(user);
    const workspaceIds = accessibleWorkspaces.map(w => w.id);
    if (workspaceIds.length === 0) return [];

    return this.pageRepository.find({
      where: { workspaceId: In(workspaceIds), status: PageStatus.PUBLISHED },
      order: { viewCount: 'DESC', likeCount: 'DESC' },
      take: limit,
      relations: ['author', 'workspace'],
    });
  }

  async getTopWorkspaces(user: User, limit: number = 10): Promise<Workspace[]> {
    const accessibleWorkspaces = await this.workspacesService.findAll(user);
    const workspaceIds = accessibleWorkspaces.map(w => w.id);
    if (workspaceIds.length === 0) return [];

    return this.workspaceRepository.find({
      where: { id: In(workspaceIds), status: WorkspaceStatus.ACTIVE },
      order: { viewCount: 'DESC' },
      take: limit,
      relations: ['owner'],
    });
  }

  async getContentStats(user: User, workspaceId?: string): Promise<any> {
    const accessibleWorkspaces = await this.workspacesService.findAll(user);
    const workspaceIds = accessibleWorkspaces.map(w => w.id);
    if (workspaceIds.length === 0) return { pagesByType: {}, pagesByStatus: {} };

    const whereWorkspace = workspaceId ? { workspaceId } : { workspaceId: In(workspaceIds) };

    const pagesByType = await this.pageRepository
      .createQueryBuilder('page')
      .select('page.type', 'type')
      .addSelect('COUNT(page.id)', 'count')
      .where(whereWorkspace)
      .groupBy('page.type')
      .getRawMany();

    const pagesByStatus = await this.pageRepository
      .createQueryBuilder('page')
      .select('page.status', 'status')
      .addSelect('COUNT(page.id)', 'count')
      .where(whereWorkspace)
      .groupBy('page.status')
      .getRawMany();

    return {
      pagesByType: Object.fromEntries(pagesByType.map(p => [p.type, parseInt(p.count, 10)])),
      pagesByStatus: Object.fromEntries(pagesByStatus.map(p => [p.status, parseInt(p.count, 10)])),
    };
  }

  async getTimeSeriesPageCreations(user: User, days: number = 30): Promise<Array<{ date: string; count: number }>> {
    const accessibleWorkspaces = await this.workspacesService.findAll(user);
    const workspaceIds = accessibleWorkspaces.map(w => w.id);
    if (workspaceIds.length === 0) return [];

    const since = new Date();
    since.setDate(since.getDate() - days);

    const rows = await this.pageRepository
      .createQueryBuilder('page')
      .select("to_char(date_trunc('day', page.\"createdAt\"), 'YYYY-MM-DD')", 'date')
      .addSelect('COUNT(page.id)', 'count')
      .where('page.workspaceId IN (:...workspaceIds)', { workspaceIds })
      .andWhere('page.createdAt >= :since', { since })
      .groupBy("date_trunc('day', page.\"createdAt\")")
      .orderBy("date_trunc('day', page.\"createdAt\")", 'ASC')
      .getRawMany();

    return rows.map(r => ({ date: r.date, count: parseInt(r.count, 10) }));
  }
}