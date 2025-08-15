import { Injectable, ForbiddenException } from '@nestjs/common';
import { PagesService } from '../pages/pages.service';
import { RealtimeService } from '../realtime/realtime.service';
import { User } from '../users/entities/user.entity';

@Injectable()
export class CollabService {
  constructor(
    private readonly pagesService: PagesService,
    private readonly realtimeService: RealtimeService,
  ) {}

  async applyPatch(pageId: string, user: User, patch: any, version?: number): Promise<{ ok: boolean }> {
    const page = await this.pagesService.findOne(pageId, user);
    if (!page.canUserEdit(user)) {
      throw new ForbiddenException('You do not have permission to edit this page');
    }

    // Broadcast patch to other collaborators
    this.realtimeService.broadcastToPage(pageId, 'page:update', { pageId, patch, version, userId: user.id });
    return { ok: true };
  }

  async presence(pageId: string, user: User, state: 'joined' | 'left' | 'active'): Promise<{ ok: boolean }> {
    this.realtimeService.broadcastToPage(pageId, 'presence:update', { pageId, userId: user.id, state });
    return { ok: true };
  }

  async typing(pageId: string, user: User, isTyping: boolean): Promise<{ ok: boolean }> {
    this.realtimeService.broadcastToPage(pageId, 'typing', { pageId, userId: user.id, isTyping });
    return { ok: true };
  }
}