import { Resolver, Query, Args, Context, Mutation } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RevisionsService } from './revisions.service';
import { PageRevision } from './entities/page-revision.entity';
import { Page } from '../pages/entities/page.entity';

@Resolver(() => PageRevision)
@UseGuards(JwtAuthGuard)
export class RevisionsResolver {
	constructor(private readonly revisionsService: RevisionsService) {}

	@Query(() => [PageRevision])
	async pageRevisions(@Args('pageId') pageId: string, @Context() context): Promise<PageRevision[]> {
		return this.revisionsService.listPageRevisions(pageId, context.req.user);
	}

	@Query(() => PageRevision)
	async pageRevision(@Args('id') id: string, @Context() context): Promise<PageRevision> {
		return this.revisionsService.getRevision(id, context.req.user);
	}

	@Query(() => Object)
	async diffRevisions(
		@Args('aId') aId: string,
		@Args('bId') bId: string,
		@Context() context,
	): Promise<any> {
		return this.revisionsService.diff(aId, bId, context.req.user);
	}

	@Mutation(() => Page)
	async restoreRevision(@Args('id') id: string, @Context() context): Promise<Page> {
		return this.revisionsService.restoreRevision(id, context.req.user);
	}
}