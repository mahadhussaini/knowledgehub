import { Resolver, Mutation, Args, Context } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CollabService } from './collab.service';

@Resolver()
@UseGuards(JwtAuthGuard)
export class CollabResolver {
  constructor(private readonly collabService: CollabService) {}

  @Mutation(() => Boolean)
  async applyPagePatch(
    @Args('pageId') pageId: string,
    @Args('patch') patch: any,
    @Args('version', { nullable: true }) version?: number,
    @Context() context?,
  ): Promise<boolean> {
    await this.collabService.applyPatch(pageId, context.req.user, patch, version);
    return true;
  }

  @Mutation(() => Boolean)
  async updatePresence(
    @Args('pageId') pageId: string,
    @Args('state') state: string,
    @Context() context?,
  ): Promise<boolean> {
    await this.collabService.presence(pageId, context.req.user, state as any);
    return true;
  }

  @Mutation(() => Boolean)
  async setTyping(
    @Args('pageId') pageId: string,
    @Args('isTyping') isTyping: boolean,
    @Context() context?,
  ): Promise<boolean> {
    await this.collabService.typing(pageId, context.req.user, isTyping);
    return true;
  }
}