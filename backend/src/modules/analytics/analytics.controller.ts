import { Controller, Get, Param, Query, UseGuards, Request } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AnalyticsService } from './analytics.service';

@Controller('analytics')
@UseGuards(JwtAuthGuard)
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  @Get('overview')
  async getOverview(@Request() req): Promise<any> {
    return this.analyticsService.getOverview(req.user);
  }

  @Get('workspace/:workspaceId')
  async getWorkspaceAnalytics(@Param('workspaceId') workspaceId: string, @Request() req): Promise<any> {
    return this.analyticsService.getWorkspaceAnalytics(workspaceId, req.user);
  }

  @Get('page/:pageId')
  async getPageAnalytics(@Param('pageId') pageId: string, @Request() req): Promise<any> {
    return this.analyticsService.getPageAnalytics(pageId, req.user);
  }

  @Get('top/pages')
  async getTopPages(@Request() req, @Query('limit') limit?: number): Promise<any> {
    return this.analyticsService.getTopPages(req.user, limit ? parseInt(limit.toString(), 10) : 10);
  }

  @Get('top/workspaces')
  async getTopWorkspaces(@Request() req, @Query('limit') limit?: number): Promise<any> {
    return this.analyticsService.getTopWorkspaces(req.user, limit ? parseInt(limit.toString(), 10) : 10);
  }

  @Get('content-stats')
  async getContentStats(@Request() req, @Query('workspaceId') workspaceId?: string): Promise<any> {
    return this.analyticsService.getContentStats(req.user, workspaceId);
  }

  @Get('timeseries/page-creations')
  async getTimeSeriesPageCreations(@Request() req, @Query('days') days?: number): Promise<any> {
    return this.analyticsService.getTimeSeriesPageCreations(req.user, days ? parseInt(days.toString(), 10) : 30);
  }
}