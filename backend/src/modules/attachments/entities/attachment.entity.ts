import { ObjectType, Field } from '@nestjs/graphql';
import { Entity, PrimaryGeneratedColumn, Column, Index, ManyToOne, CreateDateColumn } from 'typeorm';
import { Page } from '../../pages/entities/page.entity';
import { User } from '../../users/entities/user.entity';
import { Workspace } from '../../workspaces/entities/workspace.entity';

@ObjectType()
@Entity('attachments')
export class Attachment {
  @Field()
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Field()
  @Index()
  @Column('uuid')
  pageId: string;

  @Field(() => Page)
  @ManyToOne(() => Page, page => page.id, { onDelete: 'CASCADE' })
  page: Page;

  @Field()
  @Index()
  @Column('uuid')
  workspaceId: string;

  @Field(() => Workspace)
  @ManyToOne(() => Workspace, ws => ws.id, { onDelete: 'CASCADE' })
  workspace: Workspace;

  @Field()
  @Index()
  @Column('uuid')
  uploaderId: string;

  @Field(() => User)
  @ManyToOne(() => User, user => user.id, { onDelete: 'SET NULL' })
  uploader: User;

  @Field()
  @Column()
  originalName: string;

  @Field()
  @Column()
  filename: string;

  @Field()
  @Column()
  url: string;

  @Field()
  @Column()
  mimeType: string;

  @Field()
  @Column('int')
  size: number;

  @Field({ nullable: true })
  @Column({ type: 'jsonb', nullable: true })
  metadata?: any;

  @Field()
  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}