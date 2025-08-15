import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Attachment } from './entities/attachment.entity';
import { AttachmentsService } from './attachments.service';
import { AttachmentsController } from './attachments.controller';
import { AttachmentsResolver } from './attachments.resolver';
import { PagesModule } from '../pages/pages.module';
import { UploadsModule } from '../uploads/uploads.module';

@Module({
  imports: [TypeOrmModule.forFeature([Attachment]), PagesModule, UploadsModule],
  providers: [AttachmentsService, AttachmentsResolver],
  controllers: [AttachmentsController],
  exports: [AttachmentsService, TypeOrmModule],
})
export class AttachmentsModule {}