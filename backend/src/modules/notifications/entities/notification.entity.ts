import { ObjectType, Field, registerEnumType } from '@nestjs/graphql';
import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, Index, CreateDateColumn, UpdateDateColumn } from 'typeorm';
import { User } from '../../users/entities/user.entity';

export enum NotificationType {
  SYSTEM = 'SYSTEM',
  MENTION = 'MENTION',
  COMMENT_REPLY = 'COMMENT_REPLY',
  COMMENT_RESOLVED = 'COMMENT_RESOLVED',
  PAGE_PUBLISHED = 'PAGE_PUBLISHED',
  PAGE_UPDATED = 'PAGE_UPDATED',
  WORKSPACE_INVITE = 'WORKSPACE_INVITE',
}

registerEnumType(NotificationType, { name: 'NotificationType' });

@ObjectType()
@Entity('notifications')
export class Notification {
  @Field()
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Field(() => NotificationType)
  @Column({ type: 'enum', enum: NotificationType })
  type: NotificationType;

  @Field()
  @Index()
  @Column('uuid')
  userId: string; // recipient

  @Field({ nullable: true })
  @Index()
  @Column('uuid', { nullable: true })
  actorId?: string; // optional actor triggering the notification

  @Field({ nullable: true })
  @Column({ nullable: true })
  title?: string;

  @Field({ nullable: true })
  @Column({ type: 'text', nullable: true })
  message?: string;

  @Field({ nullable: true })
  @Index()
  @Column({ nullable: true })
  entityType?: string; // e.g. 'page', 'comment', 'workspace'

  @Field({ nullable: true })
  @Index()
  @Column('uuid', { nullable: true })
  entityId?: string;

  @Field({ nullable: true })
  @Column({ type: 'jsonb', nullable: true })
  metadata?: any;

  @Field()
  @Index()
  @Column({ default: false })
  isRead: boolean;

  @Field({ nullable: true })
  @Column({ type: 'timestamptz', nullable: true })
  readAt?: Date | null;

  @Field()
  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @Field()
  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;

  // Relations
  @Field(() => User, { nullable: true })
  @ManyToOne(() => User, user => user.id, { onDelete: 'CASCADE' })
  user?: User;

  @Field(() => User, { nullable: true })
  @ManyToOne(() => User, user => user.id, { onDelete: 'SET NULL', nullable: true })
  actor?: User | null;

  @Field(() => String)
  get statusText(): string {
    return this.isRead ? 'Read' : 'Unread';
  }
}