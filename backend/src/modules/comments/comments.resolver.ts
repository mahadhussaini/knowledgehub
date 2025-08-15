import { Resolver, Query, Mutation, Args, Context, ResolveField, Parent } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';

import { CommentsService } from './comments.service';
import { CreateCommentDto } from './dto/create-comment.dto';
import { UpdateCommentDto } from './dto/update-comment.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { Comment } from './entities/comment.entity';
import { User } from '../users/entities/user.entity';
import { Page } from '../pages/entities/page.entity';

@Resolver(() => Comment)
@UseGuards(JwtAuthGuard)
export class CommentsResolver {
  constructor(private readonly commentsService: CommentsService) {}

  @Query(() => [Comment])
  async comments(@Context() context, @Args('pageId', { nullable: true }) pageId?: string): Promise<Comment[]> {
    return this.commentsService.findAll(context.req.user, pageId);
  }

  @Query(() => Comment)
  async comment(@Args('id') id: string, @Context() context): Promise<Comment> {
    return this.commentsService.findOne(id, context.req.user);
  }

  @Query(() => [Comment])
  async commentsByPage(@Args('pageId') pageId: string, @Context() context): Promise<Comment[]> {
    return this.commentsService.findByPage(pageId, context.req.user);
  }

  @Query(() => [Comment])
  async commentReplies(@Args('commentId') commentId: string, @Context() context): Promise<Comment[]> {
    return this.commentsService.getReplies(commentId, context.req.user);
  }

  @Query(() => [Comment])
  async recentComments(@Context() context, @Args('limit', { nullable: true }) limit?: number): Promise<Comment[]> {
    return this.commentsService.getRecentComments(context.req.user, limit);
  }

  @Query(() => [Comment])
  async searchComments(
    @Args('query') query: string,
    @Context() context,
    @Args('pageId', { nullable: true }) pageId?: string,
  ): Promise<Comment[]> {
    return this.commentsService.searchComments(query, context.req.user, pageId);
  }

  @Query(() => [Comment])
  async userComments(@Args('userId') userId: string, @Context() context): Promise<Comment[]> {
    return this.commentsService.getUserComments(userId, context.req.user);
  }

  @Query(() => [Comment])
  async annotations(@Args('pageId') pageId: string, @Context() context): Promise<Comment[]> {
    return this.commentsService.getAnnotations(pageId, context.req.user);
  }

  @Query(() => [Comment])
  async suggestions(@Args('pageId') pageId: string, @Context() context): Promise<Comment[]> {
    return this.commentsService.getSuggestions(pageId, context.req.user);
  }

  @Query(() => [Comment])
  async unresolvedComments(@Args('pageId') pageId: string, @Context() context): Promise<Comment[]> {
    return this.commentsService.getUnresolvedComments(pageId, context.req.user);
  }

  @Mutation(() => Comment)
  async createComment(@Args('input') createCommentDto: CreateCommentDto, @Context() context): Promise<Comment> {
    return this.commentsService.create(createCommentDto, context.req.user);
  }

  @Mutation(() => Comment)
  async updateComment(
    @Args('id') id: string,
    @Args('input') updateCommentDto: UpdateCommentDto,
    @Context() context,
  ): Promise<Comment> {
    return this.commentsService.update(id, updateCommentDto, context.req.user);
  }

  @Mutation(() => String)
  async deleteComment(@Args('id') id: string, @Context() context): Promise<string> {
    await this.commentsService.remove(id, context.req.user);
    return 'Comment deleted successfully';
  }

  @Mutation(() => Comment)
  async resolveComment(@Args('id') id: string, @Context() context): Promise<Comment> {
    return this.commentsService.resolve(id, context.req.user);
  }

  @Mutation(() => Comment)
  async unresolveComment(@Args('id') id: string, @Context() context): Promise<Comment> {
    return this.commentsService.unresolve(id, context.req.user);
  }

  @Query(() => Object)
  async commentStats(@Args('pageId') pageId: string, @Context() context): Promise<any> {
    return this.commentsService.getCommentStats(pageId, context.req.user);
  }

  @Mutation(() => String)
  async incrementCommentLike(@Args('id') id: string): Promise<string> {
    await this.commentsService.incrementLikeCount(id);
    return 'Like count incremented';
  }

  @Mutation(() => String)
  async decrementCommentLike(@Args('id') id: string): Promise<string> {
    await this.commentsService.decrementLikeCount(id);
    return 'Like count decremented';
  }

  // Resolve fields
  @ResolveField(() => User)
  async author(@Parent() comment: Comment): Promise<User> {
    return comment.author;
  }

  @ResolveField(() => User, { nullable: true })
  async resolvedBy(@Parent() comment: Comment): Promise<User | null> {
    return comment.resolvedBy;
  }

  @ResolveField(() => Page)
  async page(@Parent() comment: Comment): Promise<Page> {
    return comment.page;
  }

  @ResolveField(() => Comment, { nullable: true })
  async parent(@Parent() comment: Comment): Promise<Comment | null> {
    return comment.parent;
  }

  @ResolveField(() => [Comment])
  async replies(@Parent() comment: Comment): Promise<Comment[]> {
    return comment.replies || [];
  }

  @ResolveField(() => Boolean)
  async isAuthor(@Parent() comment: Comment, @Context() context): Promise<boolean> {
    return comment.authorId === context.req.user.id;
  }

  @ResolveField(() => Boolean)
  async canEdit(@Parent() comment: Comment, @Context() context): Promise<boolean> {
    return comment.canUserEdit(context.req.user);
  }

  @ResolveField(() => Boolean)
  async canDelete(@Parent() comment: Comment, @Context() context): Promise<boolean> {
    return comment.canUserDelete(context.req.user);
  }

  @ResolveField(() => Boolean)
  async canResolve(@Parent() comment: Comment, @Context() context): Promise<boolean> {
    return comment.canUserResolve(context.req.user);
  }

  @ResolveField(() => String)
  async statusText(@Parent() comment: Comment): Promise<string> {
    return comment.statusText;
  }

  @ResolveField(() => String)
  async typeText(@Parent() comment: Comment): Promise<string> {
    return comment.typeText;
  }

  @ResolveField(() => Boolean)
  async isResolved(@Parent() comment: Comment): Promise<boolean> {
    return comment.status === 'RESOLVED';
  }

  @ResolveField(() => Boolean)
  async isAnnotation(@Parent() comment: Comment): Promise<boolean> {
    return comment.type === 'ANNOTATION';
  }

  @ResolveField(() => Boolean)
  async isSuggestion(@Parent() comment: Comment): Promise<boolean> {
    return comment.type === 'SUGGESTION';
  }

  @ResolveField(() => Boolean)
  async hasReplies(@Parent() comment: Comment): Promise<boolean> {
    return (comment.replies?.length || 0) > 0;
  }
} 