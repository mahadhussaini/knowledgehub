import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToMany,
  Index,
} from 'typeorm';
import { ObjectType, Field, ID, registerEnumType } from '@nestjs/graphql';
import { User } from '../../users/entities/user.entity';
import { Page } from '../../pages/entities/page.entity';

export enum CommentType {
  COMMENT = 'comment',
  ANNOTATION = 'annotation',
  SUGGESTION = 'suggestion',
}

export enum CommentStatus {
  ACTIVE = 'active',
  RESOLVED = 'resolved',
  DELETED = 'deleted',
}

registerEnumType(CommentType, { name: 'CommentType' });
registerEnumType(CommentStatus, { name: 'CommentStatus' });

@ObjectType()
@Entity('comments')
@Index(['pageId'])
@Index(['authorId'])
@Index(['parentId'])
export class Comment {
  @Field(() => ID)
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Field()
  @Column({ type: 'text' })
  content: string;

  @Field({ nullable: true })
  @Column({ type: 'text', nullable: true })
  excerpt?: string;

  @Field(() => CommentType)
  @Column({
    type: 'enum',
    enum: CommentType,
    default: CommentType.COMMENT,
  })
  type: CommentType;

  @Field(() => CommentStatus)
  @Column({
    type: 'enum',
    enum: CommentStatus,
    default: CommentStatus.ACTIVE,
  })
  status: CommentStatus;

  @Field({ nullable: true })
  @Column({ type: 'jsonb', nullable: true })
  annotationData?: {
    startOffset?: number;
    endOffset?: number;
    selectedText?: string;
    position?: { x: number; y: number };
  };

  @Field({ nullable: true })
  @Column({ type: 'jsonb', nullable: true })
  metadata?: Record<string, any>;

  @Field()
  @Column({ default: 0 })
  likeCount: number;

  @Field()
  @Column({ default: 0 })
  replyCount: number;

  @Field({ nullable: true })
  @Column({ nullable: true })
  resolvedAt?: Date;

  @Field({ nullable: true })
  @Column({ nullable: true })
  resolvedBy?: string;

  @Field()
  @CreateDateColumn()
  createdAt: Date;

  @Field()
  @UpdateDateColumn()
  updatedAt: Date;

  // Relationships
  @Field(() => User)
  @ManyToOne(() => User, (user) => user.comments, { onDelete: 'CASCADE' })
  author: User;

  @Field()
  @Column()
  authorId: string;

  @Field(() => Page)
  @ManyToOne(() => Page, (page) => page.comments, { onDelete: 'CASCADE' })
  page: Page;

  @Field()
  @Column()
  pageId: string;

  @Field(() => Comment, { nullable: true })
  @ManyToOne(() => Comment, (comment) => comment.replies, { nullable: true })
  parent?: Comment;

  @Field({ nullable: true })
  @Column({ nullable: true })
  parentId?: string;

  @Field(() => [Comment], { nullable: true })
  @OneToMany(() => Comment, (comment) => comment.parent)
  replies?: Comment[];

  @Field(() => User, { nullable: true })
  @ManyToOne(() => User, { nullable: true })
  resolver?: User;

  // Virtual fields
  @Field()
  get isActive(): boolean {
    return this.status === CommentStatus.ACTIVE;
  }

  @Field()
  get isResolved(): boolean {
    return this.status === CommentStatus.RESOLVED;
  }

  @Field()
  get isDeleted(): boolean {
    return this.status === CommentStatus.DELETED;
  }

  @Field()
  get isAnnotation(): boolean {
    return this.type === CommentType.ANNOTATION;
  }

  @Field()
  get isSuggestion(): boolean {
    return this.type === CommentType.SUGGESTION;
  }

  @Field()
  get isReply(): boolean {
    return !!this.parentId;
  }

  @Field()
  get hasReplies(): boolean {
    return this.replyCount > 0;
  }

  @Field()
  get wordCount(): number {
    if (!this.content) return 0;
    return this.content.trim().split(/\s+/).length;
  }

  // Helper methods
  canUserView(user: User): boolean {
    // Users can view comments on pages they can access
    return this.page.canUserView(user);
  }

  canUserEdit(user: User): boolean {
    // Authors can edit their own comments
    if (this.authorId === user.id) return true;

    // Page authors can edit comments on their pages
    if (this.page.authorId === user.id) return true;

    // Workspace editors can edit comments
    if (this.page.workspace.canUserEdit(user)) return true;

    return false;
  }

  canUserDelete(user: User): boolean {
    // Authors can delete their own comments
    if (this.authorId === user.id) return true;

    // Page authors can delete comments on their pages
    if (this.page.authorId === user.id) return true;

    // Workspace owners can delete any comment
    if (this.page.workspace.canUserManage(user)) return true;

    return false;
  }

  canUserResolve(user: User): boolean {
    // Page authors can resolve comments
    if (this.page.authorId === user.id) return true;

    // Workspace editors can resolve comments
    if (this.page.workspace.canUserEdit(user)) return true;

    return false;
  }

  resolve(resolverId: string): void {
    this.status = CommentStatus.RESOLVED;
    this.resolvedAt = new Date();
    this.resolvedBy = resolverId;
  }

  unresolve(): void {
    this.status = CommentStatus.ACTIVE;
    this.resolvedAt = null;
    this.resolvedBy = null;
  }

  incrementLikeCount(): void {
    this.likeCount += 1;
  }

  decrementLikeCount(): void {
    this.likeCount = Math.max(0, this.likeCount - 1);
  }

  incrementReplyCount(): void {
    this.replyCount += 1;
  }

  decrementReplyCount(): void {
    this.replyCount = Math.max(0, this.replyCount - 1);
  }

  softDelete(): void {
    this.status = CommentStatus.DELETED;
  }

  restore(): void {
    this.status = CommentStatus.ACTIVE;
  }
} 