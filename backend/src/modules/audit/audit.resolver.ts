import { Resolver, Query, Args, Mutation, Context } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AuditService } from './audit.service';
import { AuditLog, AuditAction } from './entities/audit-log.entity';

@Resolver(() => AuditLog)
@UseGuards(JwtAuthGuard)
export class AuditResolver {
  constructor(private readonly auditService: AuditService) {}

  @Query(() => [AuditLog])
  async auditByWorkspace(
    @Args('workspaceId') workspaceId: string,
    @Args('action', { nullable: true }) action?: AuditAction,
    @Args('userId', { nullable: true }) userId?: string,
    @Args('pageId', { nullable: true }) pageId?: string,
    @Args('limit', { nullable: true }) limit?: number,
  ): Promise<AuditLog[]> {
    return this.auditService.byWorkspace(workspaceId, { action, userId, pageId, limit });
  }

  @Query(() => [AuditLog])
  async auditByPage(@Args('pageId') pageId: string, @Args('limit', { nullable: true }) limit?: number): Promise<AuditLog[]> {
    return this.auditService.byPage(pageId, limit);
  }

  @Query(() => [AuditLog])
  async auditByUser(@Args('userId') userId: string, @Args('limit', { nullable: true }) limit?: number): Promise<AuditLog[]> {
    return this.auditService.byUser(userId, limit);
  }

  @Mutation(() => AuditLog)
  async recordAudit(@Args('input') input: Partial<AuditLog>, @Context() context): Promise<AuditLog> {
    const enriched: Partial<AuditLog> = {
      ...input,
      ip: input.ip || context.req.ip,
      userAgent: input.userAgent || context.req.headers['user-agent'],
    };
    return this.auditService.record(enriched);
  }
}