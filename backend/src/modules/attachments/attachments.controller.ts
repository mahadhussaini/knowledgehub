import { Controller, Post, Get, Delete, Param, Body, UseGuards, Request, HttpCode, HttpStatus } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AttachmentsService } from './attachments.service';
import { Attachment } from './entities/attachment.entity';

@Controller('attachments')
@UseGuards(JwtAuthGuard)
export class AttachmentsController {
  constructor(private readonly attachmentsService: AttachmentsService) {}

  @Post('page/:pageId')
  @HttpCode(HttpStatus.CREATED)
  async attach(
    @Param('pageId') pageId: string,
    @Body() body: { originalName: string; filename: string; url: string; mimeType: string; size: number; metadata?: any },
    @Request() req,
  ): Promise<Attachment> {
    return this.attachmentsService.attachToPage(pageId, req.user, body);
  }

  @Get('page/:pageId')
  async listForPage(@Param('pageId') pageId: string, @Request() req): Promise<Attachment[]> {
    return this.attachmentsService.listForPage(pageId, req.user);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(@Param('id') id: string, @Request() req): Promise<void> {
    return this.attachmentsService.remove(id, req.user);
  }
}