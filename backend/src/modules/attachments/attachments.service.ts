import { Injectable, ForbiddenException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Attachment } from './entities/attachment.entity';
import { PagesService } from '../pages/pages.service';
import { User } from '../users/entities/user.entity';

@Injectable()
export class AttachmentsService {
  constructor(
    @InjectRepository(Attachment) private readonly attachmentRepo: Repository<Attachment>,
    private readonly pagesService: PagesService,
  ) {}

  async attachToPage(
    pageId: string,
    user: User,
    payload: { originalName: string; filename: string; url: string; mimeType: string; size: number; metadata?: any },
  ): Promise<Attachment> {
    const page = await this.pagesService.findOne(pageId, user);
    if (!page.canUserEdit(user)) {
      throw new ForbiddenException('You do not have permission to attach files to this page');
    }

    const attachment = this.attachmentRepo.create({
      pageId,
      workspaceId: page.workspaceId,
      uploaderId: user.id,
      ...payload,
    });

    return this.attachmentRepo.save(attachment);
  }

  async listForPage(pageId: string, user: User): Promise<Attachment[]> {
    const page = await this.pagesService.findOne(pageId, user);
    return this.attachmentRepo.find({ where: { pageId }, order: { createdAt: 'DESC' } });
  }

  async remove(id: string, user: User): Promise<void> {
    const att = await this.attachmentRepo.findOne({ where: { id } });
    if (!att) throw new NotFoundException('Attachment not found');
    // Access via page
    const page = await this.pagesService.findOne(att.pageId, user);
    if (!page.canUserEdit(user)) {
      throw new ForbiddenException('You do not have permission to remove attachments from this page');
    }

    await this.attachmentRepo.delete(att.id);
  }
}