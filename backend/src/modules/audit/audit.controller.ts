import { Controller, Get, Post, Param, Query, Body, UseGuards, Request, HttpCode, HttpStatus } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AuditService } from './audit.service';
import { AuditLog, AuditAction } from './entities/audit-log.entity';

@Controller('audit')
@UseGuards(JwtAuthGuard)
export class AuditController {
  constructor(private readonly auditService: AuditService) {}

  @Get('workspace/:workspaceId')
  async byWorkspace(
    @Param('workspaceId') workspaceId: string,
    @Query('action') action?: AuditAction,
    @Query('userId') userId?: string,
    @Query('pageId') pageId?: string,
    @Query('limit') limit?: number,
  ): Promise<AuditLog[]> {
    return this.auditService.byWorkspace(workspaceId, { action, userId, pageId, limit: limit ? parseInt(limit.toString(), 10) : 100 });
  }

  @Get('page/:pageId')
  async byPage(@Param('pageId') pageId: string, @Query('limit') limit?: number): Promise<AuditLog[]> {
    return this.auditService.byPage(pageId, limit ? parseInt(limit.toString(), 10) : 100);
  }

  @Get('user/:userId')
  async byUser(@Param('userId') userId: string, @Query('limit') limit?: number): Promise<AuditLog[]> {
    return this.auditService.byUser(userId, limit ? parseInt(limit.toString(), 10) : 100);
  }

  @Post('record')
  @HttpCode(HttpStatus.CREATED)
  async record(@Body() body: Partial<AuditLog>, @Request() req): Promise<AuditLog> {
    const enriched: Partial<AuditLog> = {
      ...body,
      ip: body.ip || req.ip,
      userAgent: body.userAgent || req.headers['user-agent'],
    };
    return this.auditService.record(enriched);
  }
}