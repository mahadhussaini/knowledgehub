import { ObjectType, Field, registerEnumType } from '@nestjs/graphql';
import { Entity, PrimaryGeneratedColumn, Column, Index, CreateDateColumn } from 'typeorm';

export enum AuditAction {
  USER_LOGIN = 'USER_LOGIN',
  USER_LOGOUT = 'USER_LOGOUT',
  USER_CREATE = 'USER_CREATE',
  USER_UPDATE = 'USER_UPDATE',
  USER_DELETE = 'USER_DELETE',
  WORKSPACE_CREATE = 'WORKSPACE_CREATE',
  WORKSPACE_UPDATE = 'WORKSPACE_UPDATE',
  WORKSPACE_DELETE = 'WORKSPACE_DELETE',
  MEMBER_ADDED = 'MEMBER_ADDED',
  MEMBER_REMOVED = 'MEMBER_REMOVED',
  PAGE_CREATE = 'PAGE_CREATE',
  PAGE_UPDATE = 'PAGE_UPDATE',
  PAGE_PUBLISH = 'PAGE_PUBLISH',
  PAGE_UNPUBLISH = 'PAGE_UNPUBLISH',
  PAGE_ARCHIVE = 'PAGE_ARCHIVE',
  PAGE_RESTORE = 'PAGE_RESTORE',
  COMMENT_CREATE = 'COMMENT_CREATE',
  COMMENT_RESOLVE = 'COMMENT_RESOLVE',
  ATTACHMENT_ADD = 'ATTACHMENT_ADD',
  ATTACHMENT_REMOVE = 'ATTACHMENT_REMOVE',
  SEARCH_QUERY = 'SEARCH_QUERY',
}

registerEnumType(AuditAction, { name: 'AuditAction' });

@ObjectType()
@Entity('audit_logs')
export class AuditLog {
  @Field()
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Field(() => AuditAction)
  @Column({ type: 'enum', enum: AuditAction })
  action: AuditAction;

  @Field({ nullable: true })
  @Index()
  @Column('uuid', { nullable: true })
  workspaceId?: string | null;

  @Field({ nullable: true })
  @Index()
  @Column('uuid', { nullable: true })
  pageId?: string | null;

  @Field({ nullable: true })
  @Index()
  @Column('uuid', { nullable: true })
  userId?: string | null; // actor

  @Field({ nullable: true })
  @Index()
  @Column({ nullable: true })
  entityType?: string | null;

  @Field({ nullable: true })
  @Index()
  @Column('uuid', { nullable: true })
  entityId?: string | null;

  @Field({ nullable: true })
  @Column({ type: 'jsonb', nullable: true })
  metadata?: any;

  @Field({ nullable: true })
  @Column({ nullable: true })
  ip?: string | null;

  @Field({ nullable: true })
  @Column({ nullable: true })
  userAgent?: string | null;

  @Field()
  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}