import { Resolver, Mutation, Args, Context, Query } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AttachmentsService } from './attachments.service';
import { Attachment } from './entities/attachment.entity';

@Resolver(() => Attachment)
@UseGuards(JwtAuthGuard)
export class AttachmentsResolver {
  constructor(private readonly attachmentsService: AttachmentsService) {}

  @Mutation(() => Attachment)
  async attachToPage(
    @Args('pageId') pageId: string,
    @Args('originalName') originalName: string,
    @Args('filename') filename: string,
    @Args('url') url: string,
    @Args('mimeType') mimeType: string,
    @Args('size') size: number,
    @Args('metadata', { nullable: true }) metadata: any,
    @Context() context,
  ): Promise<Attachment> {
    return this.attachmentsService.attachToPage(pageId, context.req.user, { originalName, filename, url, mimeType, size, metadata });
  }

  @Query(() => [Attachment])
  async attachmentsByPage(@Args('pageId') pageId: string, @Context() context): Promise<Attachment[]> {
    return this.attachmentsService.listForPage(pageId, context.req.user);
  }

  @Mutation(() => String)
  async deleteAttachment(@Args('id') id: string, @Context() context): Promise<string> {
    await this.attachmentsService.remove(id, context.req.user);
    return 'Attachment deleted';
  }
}