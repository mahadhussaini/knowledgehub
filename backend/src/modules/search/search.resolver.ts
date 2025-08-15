import { Resolver, Query, Mutation, Args, Context } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';

import { SearchService } from './search.service';
import { SearchDto } from './dto/search.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { SearchResult } from './interfaces/search-result.interface';

@Resolver()
@UseGuards(JwtAuthGuard)
export class SearchResolver {
  constructor(private readonly searchService: SearchService) {}

  @Query(() => SearchResult)
  async search(
    @Args('input') searchDto: SearchDto,
    @Context() context,
  ): Promise<SearchResult> {
    // Save search to history
    await this.searchService.saveSearchHistory(searchDto.query, context.req.user);
    
    return this.searchService.search(searchDto, context.req.user);
  }

  @Query(() => SearchResult)
  async semanticSearch(
    @Args('query') query: string,
    @Context() context,
    @Args('types', { nullable: true }) types?: string[],
    @Args('limit', { nullable: true }) limit?: number,
  ): Promise<SearchResult> {
    // Save search to history
    await this.searchService.saveSearchHistory(query, context.req.user);
    
    return this.searchService.semanticSearch(query, context.req.user, types, limit);
  }

  @Query(() => [String])
  async searchSuggestions(
    @Args('query') query: string,
    @Context() context,
  ): Promise<string[]> {
    return this.searchService.generateSearchSuggestions(query, context.req.user);
  }

  @Query(() => [String])
  async searchHistory(
    @Context() context,
    @Args('limit', { nullable: true }) limit?: number,
  ): Promise<string[]> {
    return this.searchService.getSearchHistory(context.req.user, limit);
  }

  @Query(() => [String])
  async popularSearches(
    @Args('limit', { nullable: true }) limit?: number,
  ): Promise<string[]> {
    return this.searchService.getPopularSearches(limit);
  }

  @Query(() => Object)
  async availableFilters(@Context() context): Promise<any> {
    return this.searchService.getAvailableFilters(context.req.user);
  }

  @Query(() => Object)
  async searchAnalytics(@Context() context): Promise<any> {
    return this.searchService.getSearchAnalytics(context.req.user);
  }

  @Query(() => Object)
  async searchPages(
    @Args('query') query: string,
    @Context() context,
    @Args('workspaceId', { nullable: true }) workspaceId?: string,
    @Args('limit', { nullable: true }) limit?: number,
    @Args('offset', { nullable: true }) offset?: number,
    @Args('filters', { nullable: true }) filters?: any,
  ): Promise<any> {
    const searchDto: SearchDto = {
      query,
      types: ['pages'],
      workspaceId,
      limit: limit || 20,
      offset: offset || 0,
      filters: filters || {},
    };

    const result = await this.searchService.search(searchDto, context.req.user);
    return {
      pages: result.pages,
      total: result.pages.length,
      filters: result.filters,
    };
  }

  @Query(() => Object)
  async searchWorkspaces(
    @Args('query') query: string,
    @Context() context,
    @Args('limit', { nullable: true }) limit?: number,
    @Args('offset', { nullable: true }) offset?: number,
    @Args('filters', { nullable: true }) filters?: any,
  ): Promise<any> {
    const searchDto: SearchDto = {
      query,
      types: ['workspaces'],
      limit: limit || 20,
      offset: offset || 0,
      filters: filters || {},
    };

    const result = await this.searchService.search(searchDto, context.req.user);
    return {
      workspaces: result.workspaces,
      total: result.workspaces.length,
      filters: result.filters,
    };
  }

  @Query(() => Object)
  async searchComments(
    @Args('query') query: string,
    @Context() context,
    @Args('workspaceId', { nullable: true }) workspaceId?: string,
    @Args('limit', { nullable: true }) limit?: number,
    @Args('offset', { nullable: true }) offset?: number,
    @Args('filters', { nullable: true }) filters?: any,
  ): Promise<any> {
    const searchDto: SearchDto = {
      query,
      types: ['comments'],
      workspaceId,
      limit: limit || 20,
      offset: offset || 0,
      filters: filters || {},
    };

    const result = await this.searchService.search(searchDto, context.req.user);
    return {
      comments: result.comments,
      total: result.comments.length,
      filters: result.filters,
    };
  }

  @Query(() => Object)
  async searchUsers(
    @Args('query') query: string,
    @Context() context,
    @Args('limit', { nullable: true }) limit?: number,
    @Args('offset', { nullable: true }) offset?: number,
    @Args('filters', { nullable: true }) filters?: any,
  ): Promise<any> {
    const searchDto: SearchDto = {
      query,
      types: ['users'],
      limit: limit || 20,
      offset: offset || 0,
      filters: filters || {},
    };

    const result = await this.searchService.search(searchDto, context.req.user);
    return {
      users: result.users,
      total: result.users.length,
      filters: result.filters,
    };
  }
} 