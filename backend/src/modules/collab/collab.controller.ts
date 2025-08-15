import { Controller, Post, Body, Param, UseGuards, Request, HttpCode, HttpStatus } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CollabService } from './collab.service';

@Controller('collab')
@UseGuards(JwtAuthGuard)
export class CollabController {
  constructor(private readonly collabService: CollabService) {}

  @Post('page/:pageId/patch')
  @HttpCode(HttpStatus.OK)
  async applyPatch(
    @Param('pageId') pageId: string,
    @Body() body: { patch: any; version?: number },
    @Request() req,
  ): Promise<{ ok: boolean }> {
    return this.collabService.applyPatch(pageId, req.user, body.patch, body.version);
  }

  @Post('page/:pageId/presence')
  @HttpCode(HttpStatus.OK)
  async presence(
    @Param('pageId') pageId: string,
    @Body() body: { state: 'joined' | 'left' | 'active' },
    @Request() req,
  ): Promise<{ ok: boolean }> {
    return this.collabService.presence(pageId, req.user, body.state);
  }

  @Post('page/:pageId/typing')
  @HttpCode(HttpStatus.OK)
  async typing(
    @Param('pageId') pageId: string,
    @Body() body: { isTyping: boolean },
    @Request() req,
  ): Promise<{ ok: boolean }> {
    return this.collabService.typing(pageId, req.user, body.isTyping);
  }
}