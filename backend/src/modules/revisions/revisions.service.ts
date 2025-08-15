import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { PageRevision } from './entities/page-revision.entity';
import { PagesService } from '../pages/pages.service';
import { UsersService } from '../users/users.service';
import { User } from '../users/entities/user.entity';
import { Page } from '../pages/entities/page.entity';

@Injectable()
export class RevisionsService {
	constructor(
		@InjectRepository(PageRevision) private readonly revisionRepo: Repository<PageRevision>,
		private readonly pagesService: PagesService,
		private readonly usersService: UsersService,
	) {}

	async recordRevision(page: Page, editor: User): Promise<PageRevision> {
		const revision = this.revisionRepo.create({
			pageId: page.id,
			editorId: editor.id,
			version: page.version,
			title: page.title,
			excerpt: page.excerpt,
			content: page.content,
			metadata: page.metadata,
			publishedAt: page.publishedAt || null,
		});
		return this.revisionRepo.save(revision);
	}

	async listPageRevisions(pageId: string, user: User): Promise<PageRevision[]> {
		// Access check via page
		await this.pagesService.findOne(pageId, user);
		return this.revisionRepo.find({ where: { pageId }, order: { createdAt: 'DESC' } });
	}

	async getRevision(id: string, user: User): Promise<PageRevision> {
		const rev = await this.revisionRepo.findOne({ where: { id } });
		if (!rev) throw new NotFoundException('Revision not found');
		await this.pagesService.findOne(rev.pageId, user);
		return rev;
	}

	async restoreRevision(id: string, user: User): Promise<Page> {
		const rev = await this.getRevision(id, user);
		const page = await this.pagesService.findOne(rev.pageId, user);
		if (!page.canUserEdit(user)) {
			throw new ForbiddenException('You do not have permission to restore this page');
		}
		// Apply snapshot and bump version
		page.title = rev.title ?? page.title;
		page.excerpt = rev.excerpt ?? page.excerpt;
		page.content = rev.content;
		page.metadata = rev.metadata;
		page.version = page.version + 1;
		page.lastEditedAt = new Date();
		page.lastEditor = user;
		page.lastEditorId = user.id;
		return (this.pagesService as any).update(page.id, page, user); // reuse pagesService update path
	}

	async diff(aId: string, bId: string, user: User): Promise<{ added: number; removed: number; changed: number }> {
		const [a, b] = await Promise.all([this.getRevision(aId, user), this.getRevision(bId, user)]);
		if (a.pageId !== b.pageId) throw new ForbiddenException('Cannot diff revisions from different pages');
		// naive diff by line counts
		const aLines = (a.content || '').split('\n');
		const bLines = (b.content || '').split('\n');
		const setA = new Set(aLines);
		const setB = new Set(bLines);
		let added = 0, removed = 0, changed = 0;
		for (const line of bLines) if (!setA.has(line)) added++;
		for (const line of aLines) if (!setB.has(line)) removed++;
		changed = Math.min(added, removed);
		return { added, removed, changed };
	}
}