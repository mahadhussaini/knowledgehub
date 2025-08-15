import { ObjectType, Field } from '@nestjs/graphql';
import { Entity, PrimaryGeneratedColumn, Column, Index, ManyToOne, CreateDateColumn } from 'typeorm';
import { Page } from '../../pages/entities/page.entity';
import { User } from '../../users/entities/user.entity';

@ObjectType()
@Entity('page_revisions')
export class PageRevision {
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
	editorId: string;

	@Field(() => User)
	@ManyToOne(() => User, user => user.id, { onDelete: 'SET NULL' })
	editor: User;

	@Field()
	@Column('int')
	version: number;

	@Field({ nullable: true })
	@Column({ nullable: true })
	title?: string;

	@Field({ nullable: true })
	@Column({ nullable: true })
	excerpt?: string;

	@Field()
	@Column('text')
	content: string;

	@Field({ nullable: true })
	@Column({ type: 'jsonb', nullable: true })
	metadata?: any;

	@Field({ nullable: true })
	@Column({ type: 'timestamptz', nullable: true })
	publishedAt?: Date | null;

	@Field()
	@CreateDateColumn({ type: 'timestamptz' })
	createdAt: Date;
}