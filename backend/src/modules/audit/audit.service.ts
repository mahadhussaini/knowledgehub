import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { AuditLog, AuditAction } from './entities/audit-log.entity';

@Injectable()
export class AuditService {
  constructor(
    @InjectRepository(AuditLog) private readonly auditRepo: Repository<AuditLog>,
  ) {}

  async record(event: Partial<AuditLog>): Promise<AuditLog> {
    const log = this.auditRepo.create(event);
    return this.auditRepo.save(log);
  }

  async byWorkspace(workspaceId: string, filters?: { action?: AuditAction; userId?: string; pageId?: string; limit?: number }): Promise<AuditLog[]> {
    const qb = this.auditRepo.createQueryBuilder('log').where('log.workspaceId = :workspaceId', { workspaceId }).orderBy('log.createdAt', 'DESC');
    if (filters?.action) qb.andWhere('log.action = :action', { action: filters.action });
    if (filters?.userId) qb.andWhere('log.userId = :userId', { userId: filters.userId });
    if (filters?.pageId) qb.andWhere('log.pageId = :pageId', { pageId: filters.pageId });
    qb.limit(filters?.limit || 100);
    return qb.getMany();
  }

  async byPage(pageId: string, limit: number = 100): Promise<AuditLog[]> {
    return this.auditRepo.find({ where: { pageId }, order: { createdAt: 'DESC' }, take: limit });
  }

  async byUser(userId: string, limit: number = 100): Promise<AuditLog[]> {
    return this.auditRepo.find({ where: { userId }, order: { createdAt: 'DESC' }, take: limit });
  }
}