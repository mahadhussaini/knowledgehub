import { Controller, Get, Param, UseGuards, Request, Post, Body } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RevisionsService } from './revisions.service';
import { PageRevision } from './entities/page-revision.entity';
import { Page } from '../pages/entities/page.entity';

@Controller('revisions')
@UseGuards(JwtAuthGuard)
export class RevisionsController {
	constructor(private readonly revisionsService: RevisionsService) {}

	@Get('page/:pageId')
	async listForPage(@Param('pageId') pageId: string, @Request() req): Promise<PageRevision[]> {
		return this.revisionsService.listPageRevisions(pageId, req.user);
	}

	@Get(':id')
	async getOne(@Param('id') id: string, @Request() req): Promise<PageRevision> {
		return this.revisionsService.getRevision(id, req.user);
	}

	@Post('diff')
	async diff(@Body() body: { aId: string; bId: string }, @Request() req): Promise<any> {
		return this.revisionsService.diff(body.aId, body.bId, req.user);
	}

	@Post(':id/restore')
	async restore(@Param('id') id: string, @Request() req): Promise<Page> {
		return this.revisionsService.restoreRevision(id, req.user);
	}
}