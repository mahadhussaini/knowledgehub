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

import { CommentsService } from './comments.service';
import { CreateCommentDto } from './dto/create-comment.dto';
import { UpdateCommentDto } from './dto/update-comment.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { Comment } from './entities/comment.entity';

@Controller('comments')
@UseGuards(JwtAuthGuard)
export class CommentsController {
  constructor(private readonly commentsService: CommentsService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  async create(@Body() createCommentDto: CreateCommentDto, @Request() req): Promise<Comment> {
    return this.commentsService.create(createCommentDto, req.user);
  }

  @Get()
  async findAll(@Request() req, @Query('pageId') pageId?: string): Promise<Comment[]> {
    return this.commentsService.findAll(req.user, pageId);
  }

  @Get('recent')
  async getRecentComments(@Request() req, @Query('limit') limit?: number): Promise<Comment[]> {
    return this.commentsService.getRecentComments(req.user, limit);
  }

  @Get('search')
  async searchComments(
    @Query('q') query: string,
    @Request() req,
    @Query('pageId') pageId?: string,
  ): Promise<Comment[]> {
    return this.commentsService.searchComments(query, req.user, pageId);
  }

  @Get('user/:userId')
  async getUserComments(@Param('userId') userId: string, @Request() req): Promise<Comment[]> {
    return this.commentsService.getUserComments(userId, req.user);
  }

  @Get('page/:pageId')
  async findByPage(@Param('pageId') pageId: string, @Request() req): Promise<Comment[]> {
    return this.commentsService.findByPage(pageId, req.user);
  }

  @Get('page/:pageId/annotations')
  async getAnnotations(@Param('pageId') pageId: string, @Request() req): Promise<Comment[]> {
    return this.commentsService.getAnnotations(pageId, req.user);
  }

  @Get('page/:pageId/suggestions')
  async getSuggestions(@Param('pageId') pageId: string, @Request() req): Promise<Comment[]> {
    return this.commentsService.getSuggestions(pageId, req.user);
  }

  @Get('page/:pageId/unresolved')
  async getUnresolvedComments(@Param('pageId') pageId: string, @Request() req): Promise<Comment[]> {
    return this.commentsService.getUnresolvedComments(pageId, req.user);
  }

  @Get(':id')
  async findOne(@Param('id') id: string, @Request() req): Promise<Comment> {
    return this.commentsService.findOne(id, req.user);
  }

  @Get(':id/replies')
  async getReplies(@Param('id') id: string, @Request() req): Promise<Comment[]> {
    return this.commentsService.getReplies(id, req.user);
  }

  @Patch(':id')
  async update(
    @Param('id') id: string,
    @Body() updateCommentDto: UpdateCommentDto,
    @Request() req,
  ): Promise<Comment> {
    return this.commentsService.update(id, updateCommentDto, req.user);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(@Param('id') id: string, @Request() req): Promise<void> {
    return this.commentsService.remove(id, req.user);
  }

  @Post(':id/resolve')
  async resolve(@Param('id') id: string, @Request() req): Promise<Comment> {
    return this.commentsService.resolve(id, req.user);
  }

  @Post(':id/unresolve')
  async unresolve(@Param('id') id: string, @Request() req): Promise<Comment> {
    return this.commentsService.unresolve(id, req.user);
  }

  @Get('page/:pageId/stats')
  async getCommentStats(@Param('pageId') pageId: string, @Request() req): Promise<any> {
    return this.commentsService.getCommentStats(pageId, req.user);
  }

  @Post(':id/like')
  @HttpCode(HttpStatus.OK)
  async incrementLikeCount(@Param('id') id: string): Promise<{ message: string }> {
    await this.commentsService.incrementLikeCount(id);
    return { message: 'Like count incremented' };
  }

  @Post(':id/unlike')
  @HttpCode(HttpStatus.OK)
  async decrementLikeCount(@Param('id') id: string): Promise<{ message: string }> {
    await this.commentsService.decrementLikeCount(id);
    return { message: 'Like count decremented' };
  }
} 