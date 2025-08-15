import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToMany,
  Index,
  FullText,
} from 'typeorm';
import { ObjectType, Field, ID, registerEnumType } from '@nestjs/graphql';
import { User } from '../../users/entities/user.entity';
import { Workspace } from '../../workspaces/entities/workspace.entity';
import { Comment } from '../../comments/entities/comment.entity';

export enum PageStatus {
  DRAFT = 'draft',
  PUBLISHED = 'published',
  ARCHIVED = 'archived',
  DELETED = 'deleted',
}

export enum PageType {
  DOCUMENT = 'document',
  WIKI = 'wiki',
  NOTE = 'note',
  GUIDE = 'guide',
  TEMPLATE = 'template',
}

registerEnumType(PageStatus, { name: 'PageStatus' });
registerEnumType(PageType, { name: 'PageType' });

@ObjectType()
@Entity('pages')
@Index(['slug', 'workspaceId'], { unique: true })
@Index(['workspaceId'])
@Index(['authorId'])
@FullText(['title', 'content'], 'pages_fulltext_idx')
export class Page {
  @Field(() => ID)
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Field()
  @Column({ length: 200 })
  title: string;

  @Field()
  @Column({ length: 200 })
  slug: string;

  @Field({ nullable: true })
  @Column({ type: 'text', nullable: true })
  excerpt?: string;

  @Field()
  @Column({ type: 'text' })
  content: string;

  @Field({ nullable: true })
  @Column({ type: 'jsonb', nullable: true })
  metadata?: Record<string, any>;

  @Field(() => PageType)
  @Column({
    type: 'enum',
    enum: PageType,
    default: PageType.DOCUMENT,
  })
  type: PageType;

  @Field(() => PageStatus)
  @Column({
    type: 'enum',
    enum: PageStatus,
    default: PageStatus.DRAFT,
  })
  status: PageStatus;

  @Field()
  @Column({ default: false })
  isPinned: boolean;

  @Field()
  @Column({ default: 0 })
  viewCount: number;

  @Field()
  @Column({ default: 0 })
  likeCount: number;

  @Field()
  @Column({ default: 0 })
  commentCount: number;

  @Field({ nullable: true })
  @Column({ nullable: true })
  publishedAt?: Date;

  @Field({ nullable: true })
  @Column({ nullable: true })
  lastEditedAt?: Date;

  @Field()
  @Column({ default: 1 })
  version: number;

  @Field()
  @CreateDateColumn()
  createdAt: Date;

  @Field()
  @UpdateDateColumn()
  updatedAt: Date;

  // Relationships
  @Field(() => User)
  @ManyToOne(() => User, (user) => user.authoredPages, { onDelete: 'CASCADE' })
  author: User;

  @Field()
  @Column()
  authorId: string;

  @Field(() => User, { nullable: true })
  @ManyToOne(() => User, { nullable: true })
  lastEditor?: User;

  @Field({ nullable: true })
  @Column({ nullable: true })
  lastEditorId?: string;

  @Field(() => Workspace)
  @ManyToOne(() => Workspace, (workspace) => workspace.pages, { onDelete: 'CASCADE' })
  workspace: Workspace;

  @Field()
  @Column()
  workspaceId: string;

  @Field(() => [Comment], { nullable: true })
  @OneToMany(() => Comment, (comment) => comment.page)
  comments?: Comment[];

  // Virtual fields
  @Field()
  get isPublished(): boolean {
    return this.status === PageStatus.PUBLISHED;
  }

  @Field()
  get isDraft(): boolean {
    return this.status === PageStatus.DRAFT;
  }

  @Field()
  get isArchived(): boolean {
    return this.status === PageStatus.ARCHIVED;
  }

  @Field()
  get isDeleted(): boolean {
    return this.status === PageStatus.DELETED;
  }

  @Field()
  get hasContent(): boolean {
    return this.content && this.content.trim().length > 0;
  }

  @Field()
  get wordCount(): number {
    if (!this.content) return 0;
    return this.content.trim().split(/\s+/).length;
  }

  @Field()
  get readingTime(): number {
    const wordsPerMinute = 200;
    return Math.ceil(this.wordCount / wordsPerMinute);
  }

  // Helper methods
  canUserView(user: User): boolean {
    // Published pages are viewable by workspace members
    if (this.isPublished) {
      return this.workspace.canUserAccess(user);
    }

    // Draft pages are only viewable by authors and workspace editors
    if (this.isDraft) {
      return this.authorId === user.id || this.workspace.canUserEdit(user);
    }

    return false;
  }

  canUserEdit(user: User): boolean {
    // Authors can always edit their own pages
    if (this.authorId === user.id) return true;

    // Workspace editors can edit published pages
    if (this.isPublished && this.workspace.canUserEdit(user)) {
      return true;
    }

    return false;
  }

  canUserDelete(user: User): boolean {
    // Authors can delete their own pages
    if (this.authorId === user.id) return true;

    // Workspace owners can delete any page
    if (this.workspace.canUserManage(user)) {
      return true;
    }

    return false;
  }

  publish(): void {
    this.status = PageStatus.PUBLISHED;
    this.publishedAt = new Date();
  }

  unpublish(): void {
    this.status = PageStatus.DRAFT;
    this.publishedAt = null;
  }

  archive(): void {
    this.status = PageStatus.ARCHIVED;
  }

  incrementViewCount(): void {
    this.viewCount += 1;
  }

  incrementLikeCount(): void {
    this.likeCount += 1;
  }

  decrementLikeCount(): void {
    this.likeCount = Math.max(0, this.likeCount - 1);
  }

  updateLastEdited(editorId: string): void {
    this.lastEditorId = editorId;
    this.lastEditedAt = new Date();
    this.version += 1;
  }
} 