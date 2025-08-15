import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  Request,
  Query,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';

import { PagesService } from './pages.service';
import { CreatePageDto } from './dto/create-page.dto';
import { UpdatePageDto } from './dto/update-page.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { Page } from './entities/page.entity';

@Controller('pages')
@UseGuards(JwtAuthGuard)
export class PagesController {
  constructor(private readonly pagesService: PagesService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  async create(@Body() createPageDto: CreatePageDto, @Request() req): Promise<Page> {
    return this.pagesService.create(createPageDto, req.user);
  }

  @Get()
  async findAll(@Request() req, @Query('workspaceId') workspaceId?: string): Promise<Page[]> {
    return this.pagesService.findAll(req.user, workspaceId);
  }

  @Get('recent')
  async getRecentPages(@Request() req, @Query('limit') limit?: number): Promise<Page[]> {
    return this.pagesService.getRecentPages(req.user, limit);
  }

  @Get('popular')
  async getPopularPages(@Request() req, @Query('limit') limit?: number): Promise<Page[]> {
    return this.pagesService.getPopularPages(req.user, limit);
  }

  @Get('search')
  async searchPages(
    @Query('q') query: string,
    @Request() req,
    @Query('workspaceId') workspaceId?: string,
  ): Promise<Page[]> {
    return this.pagesService.searchPages(query, req.user, workspaceId);
  }

  @Get('user/:userId')
  async getUserPages(@Param('userId') userId: string, @Request() req): Promise<Page[]> {
    return this.pagesService.getUserPages(userId, req.user);
  }

  @Get(':id')
  async findOne(@Param('id') id: string, @Request() req): Promise<Page> {
    return this.pagesService.findOne(id, req.user);
  }

  @Get('workspace/:workspaceId/slug/:slug')
  async findBySlug(
    @Param('slug') slug: string,
    @Param('workspaceId') workspaceId: string,
    @Request() req,
  ): Promise<Page> {
    return this.pagesService.findBySlug(slug, workspaceId, req.user);
  }

  @Patch(':id')
  async update(
    @Param('id') id: string,
    @Body() updatePageDto: UpdatePageDto,
    @Request() req,
  ): Promise<Page> {
    return this.pagesService.update(id, updatePageDto, req.user);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(@Param('id') id: string, @Request() req): Promise<void> {
    return this.pagesService.remove(id, req.user);
  }

  @Post(':id/publish')
  async publish(@Param('id') id: string, @Request() req): Promise<Page> {
    return this.pagesService.publish(id, req.user);
  }

  @Post(':id/unpublish')
  async unpublish(@Param('id') id: string, @Request() req): Promise<Page> {
    return this.pagesService.unpublish(id, req.user);
  }

  @Post(':id/archive')
  async archive(@Param('id') id: string, @Request() req): Promise<Page> {
    return this.pagesService.archive(id, req.user);
  }

  @Post(':id/restore')
  async restore(@Param('id') id: string, @Request() req): Promise<Page> {
    return this.pagesService.restore(id, req.user);
  }

  @Post(':id/pin')
  async togglePin(@Param('id') id: string, @Request() req): Promise<Page> {
    return this.pagesService.togglePin(id, req.user);
  }

  @Post(':id/duplicate')
  async duplicatePage(
    @Param('id') id: string,
    @Request() req,
    @Body() body: { workspaceId?: string },
  ): Promise<Page> {
    return this.pagesService.duplicatePage(id, req.user, body.workspaceId);
  }

  @Get(':id/stats')
  async getPageStats(@Param('id') id: string, @Request() req): Promise<any> {
    return this.pagesService.getPageStats(id, req.user);
  }

  @Post(':id/view')
  @HttpCode(HttpStatus.OK)
  async incrementViewCount(@Param('id') id: string): Promise<{ message: string }> {
    await this.pagesService.incrementViewCount(id);
    return { message: 'View count incremented' };
  }

  @Post(':id/like')
  @HttpCode(HttpStatus.OK)
  async incrementLikeCount(@Param('id') id: string): Promise<{ message: string }> {
    await this.pagesService.incrementLikeCount(id);
    return { message: 'Like count incremented' };
  }

  @Post(':id/unlike')
  @HttpCode(HttpStatus.OK)
  async decrementLikeCount(@Param('id') id: string): Promise<{ message: string }> {
    await this.pagesService.decrementLikeCount(id);
    return { message: 'Like count decremented' };
  }
} 