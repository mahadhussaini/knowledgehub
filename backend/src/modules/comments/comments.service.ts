import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Comment, CommentType, CommentStatus } from './entities/comment.entity';
import { User } from '../users/entities/user.entity';
import { Page } from '../pages/entities/page.entity';
import { CreateCommentDto } from './dto/create-comment.dto';
import { UpdateCommentDto } from './dto/update-comment.dto';
import { UsersService } from '../users/users.service';
import { PagesService } from '../pages/pages.service';

@Injectable()
export class CommentsService {
  constructor(
    @InjectRepository(Comment)
    private readonly commentRepository: Repository<Comment>,
    private readonly usersService: UsersService,
    private readonly pagesService: PagesService,
  ) {}

  async create(createCommentDto: CreateCommentDto, author: User): Promise<Comment> {
    const { content, pageId, parentId, type, annotationData } = createCommentDto;

    // Verify page access
    const page = await this.pagesService.findOne(pageId, author);
    if (!page.canUserAccess(author)) {
      throw new ForbiddenException('You do not have access to comment on this page');
    }

    // If this is a reply, verify parent comment exists and is accessible
    let parentComment: Comment | null = null;
    if (parentId) {
      parentComment = await this.findOne(parentId, author);
      if (parentComment.pageId !== pageId) {
        throw new BadRequestException('Parent comment must be on the same page');
      }
    }

    const comment = this.commentRepository.create({
      ...createCommentDto,
      author,
      authorId: author.id,
      page,
      pageId,
      parent: parentComment,
      parentId,
    });

    const savedComment = await this.commentRepository.save(comment);

    // Update page comment count
    await this.updatePageCommentCount(pageId);

    // If this is a reply, update parent comment reply count
    if (parentId) {
      await this.updateParentReplyCount(parentId);
    }

    return savedComment;
  }

  async findAll(user: User, pageId?: string): Promise<Comment[]> {
    const queryBuilder = this.commentRepository
      .createQueryBuilder('comment')
      .leftJoinAndSelect('comment.author', 'author')
      .leftJoinAndSelect('comment.page', 'page')
      .leftJoinAndSelect('comment.parent', 'parent')
      .leftJoinAndSelect('comment.replies', 'replies')
      .leftJoinAndSelect('replies.author', 'replyAuthor');

    if (pageId) {
      // Get comments from specific page
      const page = await this.pagesService.findOne(pageId, user);
      queryBuilder.where('comment.pageId = :pageId', { pageId });
    } else {
      // Get comments from all accessible pages
      const accessiblePages = await this.pagesService.findAll(user);
      const pageIds = accessiblePages.map(p => p.id);
      
      if (pageIds.length === 0) {
        return [];
      }
      
      queryBuilder.where('comment.pageId IN (:...pageIds)', { pageIds });
    }

    // Only show active comments
    queryBuilder.andWhere('comment.status = :status', { status: CommentStatus.ACTIVE });

    // Get only top-level comments (no parent)
    queryBuilder.andWhere('comment.parentId IS NULL');

    return queryBuilder
      .orderBy('comment.createdAt', 'ASC')
      .getMany();
  }

  async findOne(id: string, user: User): Promise<Comment> {
    const comment = await this.commentRepository.findOne({
      where: { id },
      relations: ['author', 'page', 'parent', 'replies', 'replies.author'],
    });

    if (!comment) {
      throw new NotFoundException(`Comment with ID ${id} not found`);
    }

    // Verify access through page
    const page = await this.pagesService.findOne(comment.pageId, user);
    if (!page.canUserAccess(user)) {
      throw new ForbiddenException('You do not have access to this comment');
    }

    return comment;
  }

  async findByPage(pageId: string, user: User): Promise<Comment[]> {
    // Verify page access
    const page = await this.pagesService.findOne(pageId, user);

    return this.commentRepository.find({
      where: { pageId, status: CommentStatus.ACTIVE, parentId: null },
      relations: ['author', 'replies', 'replies.author'],
      order: { createdAt: 'ASC' },
    });
  }

  async update(id: string, updateCommentDto: UpdateCommentDto, user: User): Promise<Comment> {
    const comment = await this.findOne(id, user);

    if (!comment.canUserEdit(user)) {
      throw new ForbiddenException('You can only edit your own comments');
    }

    Object.assign(comment, updateCommentDto);
    return this.commentRepository.save(comment);
  }

  async remove(id: string, user: User): Promise<void> {
    const comment = await this.findOne(id, user);

    if (!comment.canUserDelete(user)) {
      throw new ForbiddenException('You can only delete your own comments');
    }

    // Soft delete by setting status to DELETED
    comment.status = CommentStatus.DELETED;
    await this.commentRepository.save(comment);

    // Update page comment count
    await this.updatePageCommentCount(comment.pageId);

    // If this is a reply, update parent comment reply count
    if (comment.parentId) {
      await this.updateParentReplyCount(comment.parentId);
    }
  }

  async resolve(id: string, user: User): Promise<Comment> {
    const comment = await this.findOne(id, user);

    if (!comment.canUserResolve(user)) {
      throw new ForbiddenException('You do not have permission to resolve this comment');
    }

    comment.status = CommentStatus.RESOLVED;
    comment.resolvedAt = new Date();
    comment.resolvedBy = user;
    comment.resolvedById = user.id;

    return this.commentRepository.save(comment);
  }

  async unresolve(id: string, user: User): Promise<Comment> {
    const comment = await this.findOne(id, user);

    if (!comment.canUserResolve(user)) {
      throw new ForbiddenException('You do not have permission to unresolve this comment');
    }

    comment.status = CommentStatus.ACTIVE;
    comment.resolvedAt = null;
    comment.resolvedBy = null;
    comment.resolvedById = null;

    return this.commentRepository.save(comment);
  }

  async getReplies(commentId: string, user: User): Promise<Comment[]> {
    const parentComment = await this.findOne(commentId, user);

    return this.commentRepository.find({
      where: { parentId: commentId, status: CommentStatus.ACTIVE },
      relations: ['author'],
      order: { createdAt: 'ASC' },
    });
  }

  async getUserComments(userId: string, user: User): Promise<Comment[]> {
    // Check if requesting own comments or if user has admin access
    if (userId !== user.id && user.role !== 'ADMIN') {
      throw new ForbiddenException('You can only view your own comments');
    }

    return this.commentRepository.find({
      where: { authorId: userId, status: CommentStatus.ACTIVE },
      relations: ['author', 'page', 'parent'],
      order: { createdAt: 'DESC' },
    });
  }

  async getAnnotations(pageId: string, user: User): Promise<Comment[]> {
    // Verify page access
    const page = await this.pagesService.findOne(pageId, user);

    return this.commentRepository.find({
      where: { 
        pageId, 
        type: CommentType.ANNOTATION, 
        status: CommentStatus.ACTIVE 
      },
      relations: ['author'],
      order: { createdAt: 'ASC' },
    });
  }

  async getSuggestions(pageId: string, user: User): Promise<Comment[]> {
    // Verify page access
    const page = await this.pagesService.findOne(pageId, user);

    return this.commentRepository.find({
      where: { 
        pageId, 
        type: CommentType.SUGGESTION, 
        status: CommentStatus.ACTIVE 
      },
      relations: ['author'],
      order: { createdAt: 'ASC' },
    });
  }

  async searchComments(query: string, user: User, pageId?: string): Promise<Comment[]> {
    const queryBuilder = this.commentRepository
      .createQueryBuilder('comment')
      .leftJoinAndSelect('comment.author', 'author')
      .leftJoinAndSelect('comment.page', 'page')
      .where('comment.content ILIKE :query OR comment.excerpt ILIKE :query', {
        query: `%${query}%`,
      })
      .andWhere('comment.status = :status', { status: CommentStatus.ACTIVE });

    if (pageId) {
      // Search in specific page
      const page = await this.pagesService.findOne(pageId, user);
      queryBuilder.andWhere('comment.pageId = :pageId', { pageId });
    } else {
      // Search in all accessible pages
      const accessiblePages = await this.pagesService.findAll(user);
      const pageIds = accessiblePages.map(p => p.id);
      
      if (pageIds.length === 0) {
        return [];
      }
      
      queryBuilder.andWhere('comment.pageId IN (:...pageIds)', { pageIds });
    }

    return queryBuilder
      .orderBy('comment.createdAt', 'DESC')
      .getMany();
  }

  async getCommentStats(pageId: string, user: User): Promise<any> {
    // Verify page access
    const page = await this.pagesService.findOne(pageId, user);

    const [totalComments, totalAnnotations, totalSuggestions, resolvedComments] = await Promise.all([
      this.commentRepository.count({
        where: { pageId, status: CommentStatus.ACTIVE },
      }),
      this.commentRepository.count({
        where: { pageId, type: CommentType.ANNOTATION, status: CommentStatus.ACTIVE },
      }),
      this.commentRepository.count({
        where: { pageId, type: CommentType.SUGGESTION, status: CommentStatus.ACTIVE },
      }),
      this.commentRepository.count({
        where: { pageId, status: CommentStatus.RESOLVED },
      }),
    ]);

    return {
      totalComments,
      totalAnnotations,
      totalSuggestions,
      resolvedComments,
      unresolvedComments: totalComments - resolvedComments,
    };
  }

  async incrementLikeCount(id: string): Promise<void> {
    await this.commentRepository.increment({ id }, 'likeCount', 1);
  }

  async decrementLikeCount(id: string): Promise<void> {
    await this.commentRepository.decrement({ id }, 'likeCount', 1);
  }

  private async updatePageCommentCount(pageId: string): Promise<void> {
    const commentCount = await this.commentRepository.count({
      where: { pageId, status: CommentStatus.ACTIVE },
    });

    // Update the page's comment count
    // Note: This would typically be done through a service method
    // For now, we'll just log it
    console.log(`Updated comment count for page ${pageId}: ${commentCount}`);
  }

  private async updateParentReplyCount(parentId: string): Promise<void> {
    const replyCount = await this.commentRepository.count({
      where: { parentId, status: CommentStatus.ACTIVE },
    });

    await this.commentRepository.update(parentId, { replyCount });
  }

  async getRecentComments(user: User, limit: number = 10): Promise<Comment[]> {
    const accessiblePages = await this.pagesService.findAll(user);
    const pageIds = accessiblePages.map(p => p.id);
    
    if (pageIds.length === 0) {
      return [];
    }

    return this.commentRepository
      .createQueryBuilder('comment')
      .leftJoinAndSelect('comment.author', 'author')
      .leftJoinAndSelect('comment.page', 'page')
      .where('comment.pageId IN (:...pageIds)', { pageIds })
      .andWhere('comment.status = :status', { status: CommentStatus.ACTIVE })
      .orderBy('comment.createdAt', 'DESC')
      .limit(limit)
      .getMany();
  }

  async getUnresolvedComments(pageId: string, user: User): Promise<Comment[]> {
    // Verify page access
    const page = await this.pagesService.findOne(pageId, user);

    return this.commentRepository.find({
      where: { 
        pageId, 
        status: CommentStatus.ACTIVE,
        type: CommentType.SUGGESTION,
      },
      relations: ['author'],
      order: { createdAt: 'ASC' },
    });
  }
} 