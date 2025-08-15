import {
  Injectable,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { User } from '../users/entities/user.entity';
import { Workspace } from '../workspaces/entities/workspace.entity';
import { Page } from '../pages/entities/page.entity';
import { Comment } from '../comments/entities/comment.entity';
import { UsersService } from '../users/users.service';
import { WorkspacesService } from '../workspaces/workspaces.service';
import { PagesService } from '../pages/pages.service';
import { CommentsService } from '../comments/comments.service';
import { AiService } from '../ai/ai.service';
import { SearchDto } from './dto/search.dto';
import { SearchResult } from './interfaces/search-result.interface';

@Injectable()
export class SearchService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Workspace)
    private readonly workspaceRepository: Repository<Workspace>,
    @InjectRepository(Page)
    private readonly pageRepository: Repository<Page>,
    @InjectRepository(Comment)
    private readonly commentRepository: Repository<Comment>,
    private readonly usersService: UsersService,
    private readonly workspacesService: WorkspacesService,
    private readonly pagesService: PagesService,
    private readonly commentsService: CommentsService,
    private readonly aiService: AiService,
  ) {}

  async search(searchDto: SearchDto, user: User): Promise<SearchResult> {
    const { query, types, workspaceId, filters, limit = 20, offset = 0 } = searchDto;

    if (!query || query.trim().length === 0) {
      throw new BadRequestException('Search query is required');
    }

    const results: SearchResult = {
      query,
      total: 0,
      pages: [],
      workspaces: [],
      comments: [],
      users: [],
      suggestions: [],
      filters: {
        applied: filters || {},
        available: await this.getAvailableFilters(user),
      },
    };

    // Get accessible workspaces for filtering
    const accessibleWorkspaces = await this.workspacesService.findAll(user);
    const workspaceIds = accessibleWorkspaces.map(w => w.id);

    if (workspaceIds.length === 0) {
      return results;
    }

    // Perform searches based on requested types
    const searchPromises: Promise<any>[] = [];

    if (!types || types.includes('pages')) {
      searchPromises.push(this.searchPages(query, user, workspaceId, filters, limit, offset));
    }

    if (!types || types.includes('workspaces')) {
      searchPromises.push(this.searchWorkspaces(query, user, filters, limit, offset));
    }

    if (!types || types.includes('comments')) {
      searchPromises.push(this.searchComments(query, user, workspaceId, filters, limit, offset));
    }

    if (!types || types.includes('users')) {
      searchPromises.push(this.searchUsers(query, user, filters, limit, offset));
    }

    // Execute all searches in parallel
    const searchResults = await Promise.all(searchPromises);

    // Combine results
    let resultIndex = 0;
    if (!types || types.includes('pages')) {
      results.pages = searchResults[resultIndex++] || [];
    }
    if (!types || types.includes('workspaces')) {
      results.workspaces = searchResults[resultIndex++] || [];
    }
    if (!types || types.includes('comments')) {
      results.comments = searchResults[resultIndex++] || [];
    }
    if (!types || types.includes('users')) {
      results.users = searchResults[resultIndex++] || [];
    }

    // Calculate total
    results.total = results.pages.length + results.workspaces.length + results.comments.length + results.users.length;

    // Generate AI-powered suggestions
    if (results.total === 0) {
      results.suggestions = await this.generateSearchSuggestions(query, user);
    }

    return results;
  }

  async searchPages(
    query: string,
    user: User,
    workspaceId?: string,
    filters?: any,
    limit: number = 20,
    offset: number = 0,
  ): Promise<Page[]> {
    const queryBuilder = this.pageRepository
      .createQueryBuilder('page')
      .leftJoinAndSelect('page.author', 'author')
      .leftJoinAndSelect('page.workspace', 'workspace')
      .leftJoinAndSelect('workspace.owner', 'workspaceOwner');

    // Apply workspace filter
    if (workspaceId) {
      queryBuilder.where('page.workspaceId = :workspaceId', { workspaceId });
    } else {
      const accessibleWorkspaces = await this.workspacesService.findAll(user);
      const workspaceIds = accessibleWorkspaces.map(w => w.id);
      queryBuilder.where('page.workspaceId IN (:...workspaceIds)', { workspaceIds });
    }

    // Apply full-text search
    queryBuilder.andWhere(
      `(
        to_tsvector('english', page.title) @@ plainto_tsquery('english', :query) OR
        to_tsvector('english', page.content) @@ plainto_tsquery('english', :query) OR
        to_tsvector('english', page.excerpt) @@ plainto_tsquery('english', :query) OR
        page.title ILIKE :likeQuery OR
        page.content ILIKE :likeQuery OR
        page.excerpt ILIKE :likeQuery
      )`,
      { query, likeQuery: `%${query}%` }
    );

    // Apply filters
    if (filters?.pageType) {
      queryBuilder.andWhere('page.type = :pageType', { pageType: filters.pageType });
    }

    if (filters?.status) {
      queryBuilder.andWhere('page.status = :status', { status: filters.status });
    }

    if (filters?.authorId) {
      queryBuilder.andWhere('page.authorId = :authorId', { authorId: filters.authorId });
    }

    if (filters?.dateFrom) {
      queryBuilder.andWhere('page.createdAt >= :dateFrom', { dateFrom: filters.dateFrom });
    }

    if (filters?.dateTo) {
      queryBuilder.andWhere('page.createdAt <= :dateTo', { dateTo: filters.dateTo });
    }

    // Apply sorting
    const sortBy = filters?.sortBy || 'relevance';
    const sortOrder = filters?.sortOrder || 'DESC';

    switch (sortBy) {
      case 'relevance':
        // Use full-text search ranking
        queryBuilder.orderBy(
          `ts_rank(to_tsvector('english', page.title), plainto_tsquery('english', :query)) + 
           ts_rank(to_tsvector('english', page.content), plainto_tsquery('english', :query))`,
          'DESC'
        );
        break;
      case 'date':
        queryBuilder.orderBy('page.createdAt', sortOrder);
        break;
      case 'title':
        queryBuilder.orderBy('page.title', sortOrder);
        break;
      case 'views':
        queryBuilder.orderBy('page.viewCount', sortOrder);
        break;
      case 'likes':
        queryBuilder.orderBy('page.likeCount', sortOrder);
        break;
      default:
        queryBuilder.orderBy('page.createdAt', 'DESC');
    }

    queryBuilder.limit(limit).offset(offset);

    return queryBuilder.getMany();
  }

  async searchWorkspaces(
    query: string,
    user: User,
    filters?: any,
    limit: number = 20,
    offset: number = 0,
  ): Promise<Workspace[]> {
    const queryBuilder = this.workspaceRepository
      .createQueryBuilder('workspace')
      .leftJoinAndSelect('workspace.owner', 'owner')
      .leftJoinAndSelect('workspace.members', 'members');

    // Apply full-text search
    queryBuilder.where(
      `(
        to_tsvector('english', workspace.name) @@ plainto_tsquery('english', :query) OR
        to_tsvector('english', workspace.description) @@ plainto_tsquery('english', :query) OR
        workspace.name ILIKE :likeQuery OR
        workspace.description ILIKE :likeQuery
      )`,
      { query, likeQuery: `%${query}%` }
    );

    // Show public workspaces and user's own workspaces
    queryBuilder.andWhere(
      'workspace.visibility = :public OR workspace.ownerId = :userId OR members.id = :userId',
      { public: 'PUBLIC', userId: user.id }
    );

    // Only show active workspaces
    queryBuilder.andWhere('workspace.status = :status', { status: 'ACTIVE' });

    // Apply filters
    if (filters?.visibility) {
      queryBuilder.andWhere('workspace.visibility = :visibility', { visibility: filters.visibility });
    }

    if (filters?.ownerId) {
      queryBuilder.andWhere('workspace.ownerId = :ownerId', { ownerId: filters.ownerId });
    }

    // Apply sorting
    const sortBy = filters?.sortBy || 'relevance';
    const sortOrder = filters?.sortOrder || 'DESC';

    switch (sortBy) {
      case 'relevance':
        queryBuilder.orderBy(
          `ts_rank(to_tsvector('english', workspace.name), plainto_tsquery('english', :query)) + 
           ts_rank(to_tsvector('english', workspace.description), plainto_tsquery('english', :query))`,
          'DESC'
        );
        break;
      case 'date':
        queryBuilder.orderBy('workspace.createdAt', sortOrder);
        break;
      case 'name':
        queryBuilder.orderBy('workspace.name', sortOrder);
        break;
      case 'views':
        queryBuilder.orderBy('workspace.viewCount', sortOrder);
        break;
      case 'pages':
        queryBuilder.orderBy('workspace.pageCount', sortOrder);
        break;
      default:
        queryBuilder.orderBy('workspace.createdAt', 'DESC');
    }

    queryBuilder.limit(limit).offset(offset);

    return queryBuilder.getMany();
  }

  async searchComments(
    query: string,
    user: User,
    workspaceId?: string,
    filters?: any,
    limit: number = 20,
    offset: number = 0,
  ): Promise<Comment[]> {
    const queryBuilder = this.commentRepository
      .createQueryBuilder('comment')
      .leftJoinAndSelect('comment.author', 'author')
      .leftJoinAndSelect('comment.page', 'page')
      .leftJoinAndSelect('page.workspace', 'workspace');

    // Apply workspace filter
    if (workspaceId) {
      queryBuilder.where('page.workspaceId = :workspaceId', { workspaceId });
    } else {
      const accessibleWorkspaces = await this.workspacesService.findAll(user);
      const workspaceIds = accessibleWorkspaces.map(w => w.id);
      queryBuilder.where('page.workspaceId IN (:...workspaceIds)', { workspaceIds });
    }

    // Apply full-text search
    queryBuilder.andWhere(
      `(
        to_tsvector('english', comment.content) @@ plainto_tsquery('english', :query) OR
        to_tsvector('english', comment.excerpt) @@ plainto_tsquery('english', :query) OR
        comment.content ILIKE :likeQuery OR
        comment.excerpt ILIKE :likeQuery
      )`,
      { query, likeQuery: `%${query}%` }
    );

    // Only show active comments
    queryBuilder.andWhere('comment.status = :status', { status: 'ACTIVE' });

    // Apply filters
    if (filters?.commentType) {
      queryBuilder.andWhere('comment.type = :commentType', { commentType: filters.commentType });
    }

    if (filters?.authorId) {
      queryBuilder.andWhere('comment.authorId = :authorId', { authorId: filters.authorId });
    }

    if (filters?.dateFrom) {
      queryBuilder.andWhere('comment.createdAt >= :dateFrom', { dateFrom: filters.dateFrom });
    }

    if (filters?.dateTo) {
      queryBuilder.andWhere('comment.createdAt <= :dateTo', { dateTo: filters.dateTo });
    }

    // Apply sorting
    const sortBy = filters?.sortBy || 'relevance';
    const sortOrder = filters?.sortOrder || 'DESC';

    switch (sortBy) {
      case 'relevance':
        queryBuilder.orderBy(
          `ts_rank(to_tsvector('english', comment.content), plainto_tsquery('english', :query))`,
          'DESC'
        );
        break;
      case 'date':
        queryBuilder.orderBy('comment.createdAt', sortOrder);
        break;
      case 'likes':
        queryBuilder.orderBy('comment.likeCount', sortOrder);
        break;
      default:
        queryBuilder.orderBy('comment.createdAt', 'DESC');
    }

    queryBuilder.limit(limit).offset(offset);

    return queryBuilder.getMany();
  }

  async searchUsers(
    query: string,
    user: User,
    filters?: any,
    limit: number = 20,
    offset: number = 0,
  ): Promise<User[]> {
    const queryBuilder = this.userRepository
      .createQueryBuilder('user');

    // Apply full-text search
    queryBuilder.where(
      `(
        to_tsvector('english', user.firstName || '') @@ plainto_tsquery('english', :query) OR
        to_tsvector('english', user.lastName || '') @@ plainto_tsquery('english', :query) OR
        to_tsvector('english', user.username || '') @@ plainto_tsquery('english', :query) OR
        to_tsvector('english', user.bio || '') @@ plainto_tsquery('english', :query) OR
        user.firstName ILIKE :likeQuery OR
        user.lastName ILIKE :likeQuery OR
        user.username ILIKE :likeQuery OR
        user.bio ILIKE :likeQuery
      )`,
      { query, likeQuery: `%${query}%` }
    );

    // Only show active users
    queryBuilder.andWhere('user.status = :status', { status: 'ACTIVE' });

    // Apply filters
    if (filters?.role) {
      queryBuilder.andWhere('user.role = :role', { role: filters.role });
    }

    if (filters?.status) {
      queryBuilder.andWhere('user.status = :status', { status: filters.status });
    }

    // Apply sorting
    const sortBy = filters?.sortBy || 'relevance';
    const sortOrder = filters?.sortOrder || 'DESC';

    switch (sortBy) {
      case 'relevance':
        queryBuilder.orderBy(
          `ts_rank(to_tsvector('english', user.firstName || ''), plainto_tsquery('english', :query)) + 
           ts_rank(to_tsvector('english', user.lastName || ''), plainto_tsquery('english', :query)) + 
           ts_rank(to_tsvector('english', user.username || ''), plainto_tsquery('english', :query))`,
          'DESC'
        );
        break;
      case 'name':
        queryBuilder.orderBy('user.firstName', sortOrder);
        break;
      case 'username':
        queryBuilder.orderBy('user.username', sortOrder);
        break;
      case 'date':
        queryBuilder.orderBy('user.createdAt', sortOrder);
        break;
      default:
        queryBuilder.orderBy('user.createdAt', 'DESC');
    }

    queryBuilder.limit(limit).offset(offset);

    return queryBuilder.getMany();
  }

  async semanticSearch(query: string, user: User, types?: string[], limit: number = 20): Promise<SearchResult> {
    // Generate semantic embeddings for the query
    const queryEmbedding = await this.aiService.generateEmbedding(query);

    // Perform semantic search based on types
    const results: SearchResult = {
      query,
      total: 0,
      pages: [],
      workspaces: [],
      comments: [],
      users: [],
      suggestions: [],
      filters: {
        applied: {},
        available: await this.getAvailableFilters(user),
      },
    };

    // For now, we'll use a simplified approach
    // In a production system, you'd store embeddings in a vector database
    // and perform similarity searches

    if (!types || types.includes('pages')) {
      results.pages = await this.searchPages(query, user, undefined, {}, limit, 0);
    }

    if (!types || types.includes('workspaces')) {
      results.workspaces = await this.searchWorkspaces(query, user, {}, limit, 0);
    }

    if (!types || types.includes('comments')) {
      results.comments = await this.searchComments(query, user, undefined, {}, limit, 0);
    }

    results.total = results.pages.length + results.workspaces.length + results.comments.length;

    return results;
  }

  async generateSearchSuggestions(query: string, user: User): Promise<string[]> {
    try {
      // Use AI service to generate search suggestions
      const suggestions = await this.aiService.generateSearchSuggestions(query);
      return suggestions.slice(0, 5); // Limit to 5 suggestions
    } catch (error) {
      // Fallback to simple suggestions
      return [
        'Try different keywords',
        'Use more specific terms',
        'Check spelling',
        'Use quotes for exact phrases',
        'Try broader search terms',
      ];
    }
  }

  async getSearchHistory(user: User, limit: number = 10): Promise<string[]> {
    // In a production system, you'd store search history in the database
    // For now, return empty array
    return [];
  }

  async saveSearchHistory(query: string, user: User): Promise<void> {
    // In a production system, you'd save search history to the database
    // For now, just log it
    console.log(`Search saved for user ${user.id}: ${query}`);
  }

  async getPopularSearches(limit: number = 10): Promise<string[]> {
    // In a production system, you'd aggregate search history from the database
    // For now, return some example popular searches
    return [
      'getting started',
      'api documentation',
      'troubleshooting',
      'best practices',
      'configuration',
    ];
  }

  async getAvailableFilters(user: User): Promise<any> {
    const accessibleWorkspaces = await this.workspacesService.findAll(user);
    const workspaceIds = accessibleWorkspaces.map(w => w.id);

    const [pageTypes, pageStatuses, commentTypes, userRoles] = await Promise.all([
      this.pageRepository
        .createQueryBuilder('page')
        .select('DISTINCT page.type', 'type')
        .where('page.workspaceId IN (:...workspaceIds)', { workspaceIds })
        .getRawMany(),
      this.pageRepository
        .createQueryBuilder('page')
        .select('DISTINCT page.status', 'status')
        .where('page.workspaceId IN (:...workspaceIds)', { workspaceIds })
        .getRawMany(),
      this.commentRepository
        .createQueryBuilder('comment')
        .leftJoin('comment.page', 'page')
        .select('DISTINCT comment.type', 'type')
        .where('page.workspaceId IN (:...workspaceIds)', { workspaceIds })
        .getRawMany(),
      this.userRepository
        .createQueryBuilder('user')
        .select('DISTINCT user.role', 'role')
        .where('user.status = :status', { status: 'ACTIVE' })
        .getRawMany(),
    ]);

    return {
      pageTypes: pageTypes.map(p => p.type),
      pageStatuses: pageStatuses.map(p => p.status),
      commentTypes: commentTypes.map(c => c.type),
      userRoles: userRoles.map(u => u.role),
      workspaces: accessibleWorkspaces.map(w => ({ id: w.id, name: w.name })),
    };
  }

  async getSearchAnalytics(user: User): Promise<any> {
    // In a production system, you'd aggregate search analytics from the database
    return {
      totalSearches: 0,
      popularQueries: [],
      searchTrends: [],
      noResultsQueries: [],
    };
  }
} 