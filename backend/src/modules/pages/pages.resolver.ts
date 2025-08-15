import { Resolver, Query, Mutation, Args, Context, ResolveField, Parent } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';

import { PagesService } from './pages.service';
import { CreatePageDto } from './dto/create-page.dto';
import { UpdatePageDto } from './dto/update-page.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { Page } from './entities/page.entity';
import { User } from '../users/entities/user.entity';
import { Workspace } from '../workspaces/entities/workspace.entity';
import { Comment } from '../comments/entities/comment.entity';

@Resolver(() => Page)
@UseGuards(JwtAuthGuard)
export class PagesResolver {
  constructor(private readonly pagesService: PagesService) {}

  @Query(() => [Page])
  async pages(@Context() context, @Args('workspaceId', { nullable: true }) workspaceId?: string): Promise<Page[]> {
    return this.pagesService.findAll(context.req.user, workspaceId);
  }

  @Query(() => Page)
  async page(@Args('id') id: string, @Context() context): Promise<Page> {
    return this.pagesService.findOne(id, context.req.user);
  }

  @Query(() => Page)
  async pageBySlug(
    @Args('slug') slug: string,
    @Args('workspaceId') workspaceId: string,
    @Context() context,
  ): Promise<Page> {
    return this.pagesService.findBySlug(slug, workspaceId, context.req.user);
  }

  @Query(() => [Page])
  async recentPages(@Context() context, @Args('limit', { nullable: true }) limit?: number): Promise<Page[]> {
    return this.pagesService.getRecentPages(context.req.user, limit);
  }

  @Query(() => [Page])
  async popularPages(@Context() context, @Args('limit', { nullable: true }) limit?: number): Promise<Page[]> {
    return this.pagesService.getPopularPages(context.req.user, limit);
  }

  @Query(() => [Page])
  async searchPages(
    @Args('query') query: string,
    @Context() context,
    @Args('workspaceId', { nullable: true }) workspaceId?: string,
  ): Promise<Page[]> {
    return this.pagesService.searchPages(query, context.req.user, workspaceId);
  }

  @Query(() => [Page])
  async userPages(@Args('userId') userId: string, @Context() context): Promise<Page[]> {
    return this.pagesService.getUserPages(userId, context.req.user);
  }

  @Mutation(() => Page)
  async createPage(@Args('input') createPageDto: CreatePageDto, @Context() context): Promise<Page> {
    return this.pagesService.create(createPageDto, context.req.user);
  }

  @Mutation(() => Page)
  async updatePage(
    @Args('id') id: string,
    @Args('input') updatePageDto: UpdatePageDto,
    @Context() context,
  ): Promise<Page> {
    return this.pagesService.update(id, updatePageDto, context.req.user);
  }

  @Mutation(() => String)
  async deletePage(@Args('id') id: string, @Context() context): Promise<string> {
    await this.pagesService.remove(id, context.req.user);
    return 'Page deleted successfully';
  }

  @Mutation(() => Page)
  async publishPage(@Args('id') id: string, @Context() context): Promise<Page> {
    return this.pagesService.publish(id, context.req.user);
  }

  @Mutation(() => Page)
  async unpublishPage(@Args('id') id: string, @Context() context): Promise<Page> {
    return this.pagesService.unpublish(id, context.req.user);
  }

  @Mutation(() => Page)
  async archivePage(@Args('id') id: string, @Context() context): Promise<Page> {
    return this.pagesService.archive(id, context.req.user);
  }

  @Mutation(() => Page)
  async restorePage(@Args('id') id: string, @Context() context): Promise<Page> {
    return this.pagesService.restore(id, context.req.user);
  }

  @Mutation(() => Page)
  async togglePagePin(@Args('id') id: string, @Context() context): Promise<Page> {
    return this.pagesService.togglePin(id, context.req.user);
  }

  @Mutation(() => Page)
  async duplicatePage(
    @Args('id') id: string,
    @Context() context,
    @Args('workspaceId', { nullable: true }) workspaceId?: string,
  ): Promise<Page> {
    return this.pagesService.duplicatePage(id, context.req.user, workspaceId);
  }

  @Query(() => Object)
  async pageStats(@Args('id') id: string, @Context() context): Promise<any> {
    return this.pagesService.getPageStats(id, context.req.user);
  }

  @Mutation(() => String)
  async incrementPageView(@Args('id') id: string): Promise<string> {
    await this.pagesService.incrementViewCount(id);
    return 'View count incremented';
  }

  @Mutation(() => String)
  async incrementPageLike(@Args('id') id: string): Promise<string> {
    await this.pagesService.incrementLikeCount(id);
    return 'Like count incremented';
  }

  @Mutation(() => String)
  async decrementPageLike(@Args('id') id: string): Promise<string> {
    await this.pagesService.decrementLikeCount(id);
    return 'Like count decremented';
  }

  // Resolve fields
  @ResolveField(() => User)
  async author(@Parent() page: Page): Promise<User> {
    return page.author;
  }

  @ResolveField(() => User)
  async lastEditor(@Parent() page: Page): Promise<User> {
    return page.lastEditor;
  }

  @ResolveField(() => Workspace)
  async workspace(@Parent() page: Page): Promise<Workspace> {
    return page.workspace;
  }

  @ResolveField(() => [Comment])
  async comments(@Parent() page: Page): Promise<Comment[]> {
    return page.comments || [];
  }

  @ResolveField(() => Boolean)
  async isAuthor(@Parent() page: Page, @Context() context): Promise<boolean> {
    return page.authorId === context.req.user.id;
  }

  @ResolveField(() => Boolean)
  async canEdit(@Parent() page: Page, @Context() context): Promise<boolean> {
    return page.canUserEdit(context.req.user);
  }

  @ResolveField(() => Boolean)
  async canDelete(@Parent() page: Page, @Context() context): Promise<boolean> {
    return page.canUserDelete(context.req.user);
  }

  @ResolveField(() => Boolean)
  async canPublish(@Parent() page: Page, @Context() context): Promise<boolean> {
    return page.canUserEdit(context.req.user);
  }

  @ResolveField(() => String)
  async statusText(@Parent() page: Page): Promise<string> {
    return page.statusText;
  }

  @ResolveField(() => String)
  async typeText(@Parent() page: Page): Promise<string> {
    return page.typeText;
  }

  @ResolveField(() => Number)
  async wordCount(@Parent() page: Page): Promise<number> {
    return page.wordCount;
  }

  @ResolveField(() => Number)
  async readingTime(@Parent() page: Page): Promise<number> {
    return page.readingTime;
  }
} 