import { Resolver, Query, Args, Context } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AnalyticsService } from './analytics.service';

@Resolver()
@UseGuards(JwtAuthGuard)
export class AnalyticsResolver {
  constructor(private readonly analyticsService: AnalyticsService) {}

  @Query(() => Object)
  async analyticsOverview(@Context() context): Promise<any> {
    return this.analyticsService.getOverview(context.req.user);
  }

  @Query(() => Object)
  async workspaceAnalytics(@Args('workspaceId') workspaceId: string, @Context() context): Promise<any> {
    return this.analyticsService.getWorkspaceAnalytics(workspaceId, context.req.user);
  }

  @Query(() => Object)
  async pageAnalytics(@Args('pageId') pageId: string, @Context() context): Promise<any> {
    return this.analyticsService.getPageAnalytics(pageId, context.req.user);
  }

  @Query(() => [Object])
  async topPages(@Context() context, @Args('limit', { nullable: true }) limit?: number): Promise<any[]> {
    return this.analyticsService.getTopPages(context.req.user, limit || 10);
  }

  @Query(() => [Object])
  async topWorkspaces(@Context() context, @Args('limit', { nullable: true }) limit?: number): Promise<any[]> {
    return this.analyticsService.getTopWorkspaces(context.req.user, limit || 10);
  }

  @Query(() => Object)
  async contentStats(@Context() context, @Args('workspaceId', { nullable: true }) workspaceId?: string): Promise<any> {
    return this.analyticsService.getContentStats(context.req.user, workspaceId);
  }

  @Query(() => [Object])
  async timeSeriesPageCreations(@Context() context, @Args('days', { nullable: true }) days?: number): Promise<any[]> {
    return this.analyticsService.getTimeSeriesPageCreations(context.req.user, days || 30);
  }
}