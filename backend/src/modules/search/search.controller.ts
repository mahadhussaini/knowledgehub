import {
  Controller,
  Get,
  Post,
  Body,
  UseGuards,
  Request,
  Query,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';

import { SearchService } from './search.service';
import { SearchDto } from './dto/search.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { SearchResult } from './interfaces/search-result.interface';

@Controller('search')
@UseGuards(JwtAuthGuard)
export class SearchController {
  constructor(private readonly searchService: SearchService) {}

  @Post()
  @HttpCode(HttpStatus.OK)
  async search(@Body() searchDto: SearchDto, @Request() req): Promise<SearchResult> {
    // Save search to history
    await this.searchService.saveSearchHistory(searchDto.query, req.user);
    
    return this.searchService.search(searchDto, req.user);
  }

  @Post('semantic')
  @HttpCode(HttpStatus.OK)
  async semanticSearch(
    @Body() body: { query: string; types?: string[]; limit?: number },
    @Request() req,
  ): Promise<SearchResult> {
    const { query, types, limit = 20 } = body;
    
    // Save search to history
    await this.searchService.saveSearchHistory(query, req.user);
    
    return this.searchService.semanticSearch(query, req.user, types, limit);
  }

  @Get('suggestions')
  async getSearchSuggestions(@Query('query') query: string, @Request() req): Promise<string[]> {
    return this.searchService.generateSearchSuggestions(query, req.user);
  }

  @Get('history')
  async getSearchHistory(@Request() req, @Query('limit') limit?: number): Promise<string[]> {
    return this.searchService.getSearchHistory(req.user, limit);
  }

  @Get('popular')
  async getPopularSearches(@Query('limit') limit?: number): Promise<string[]> {
    return this.searchService.getPopularSearches(limit);
  }

  @Get('filters')
  async getAvailableFilters(@Request() req): Promise<any> {
    return this.searchService.getAvailableFilters(req.user);
  }

  @Get('analytics')
  async getSearchAnalytics(@Request() req): Promise<any> {
    return this.searchService.getSearchAnalytics(req.user);
  }

  @Get('pages')
  async searchPages(
    @Query('q') query: string,
    @Request() req,
    @Query('workspaceId') workspaceId?: string,
    @Query('limit') limit?: number,
    @Query('offset') offset?: number,
    @Query('filters') filters?: string,
  ): Promise<any> {
    const searchDto: SearchDto = {
      query,
      types: ['pages'],
      workspaceId,
      limit: limit ? parseInt(limit.toString()) : 20,
      offset: offset ? parseInt(offset.toString()) : 0,
      filters: filters ? JSON.parse(filters) : {},
    };

    const result = await this.searchService.search(searchDto, req.user);
    return {
      pages: result.pages,
      total: result.pages.length,
      filters: result.filters,
    };
  }

  @Get('workspaces')
  async searchWorkspaces(
    @Query('q') query: string,
    @Request() req,
    @Query('limit') limit?: number,
    @Query('offset') offset?: number,
    @Query('filters') filters?: string,
  ): Promise<any> {
    const searchDto: SearchDto = {
      query,
      types: ['workspaces'],
      limit: limit ? parseInt(limit.toString()) : 20,
      offset: offset ? parseInt(offset.toString()) : 0,
      filters: filters ? JSON.parse(filters) : {},
    };

    const result = await this.searchService.search(searchDto, req.user);
    return {
      workspaces: result.workspaces,
      total: result.workspaces.length,
      filters: result.filters,
    };
  }

  @Get('comments')
  async searchComments(
    @Query('q') query: string,
    @Request() req,
    @Query('workspaceId') workspaceId?: string,
    @Query('limit') limit?: number,
    @Query('offset') offset?: number,
    @Query('filters') filters?: string,
  ): Promise<any> {
    const searchDto: SearchDto = {
      query,
      types: ['comments'],
      workspaceId,
      limit: limit ? parseInt(limit.toString()) : 20,
      offset: offset ? parseInt(offset.toString()) : 0,
      filters: filters ? JSON.parse(filters) : {},
    };

    const result = await this.searchService.search(searchDto, req.user);
    return {
      comments: result.comments,
      total: result.comments.length,
      filters: result.filters,
    };
  }

  @Get('users')
  async searchUsers(
    @Query('q') query: string,
    @Request() req,
    @Query('limit') limit?: number,
    @Query('offset') offset?: number,
    @Query('filters') filters?: string,
  ): Promise<any> {
    const searchDto: SearchDto = {
      query,
      types: ['users'],
      limit: limit ? parseInt(limit.toString()) : 20,
      offset: offset ? parseInt(offset.toString()) : 0,
      filters: filters ? JSON.parse(filters) : {},
    };

    const result = await this.searchService.search(searchDto, req.user);
    return {
      users: result.users,
      total: result.users.length,
      filters: result.filters,
    };
  }
} 