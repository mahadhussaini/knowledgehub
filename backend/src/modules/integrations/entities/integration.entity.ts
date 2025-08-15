import { ObjectType, Field, registerEnumType } from '@nestjs/graphql';
import { Entity, PrimaryGeneratedColumn, Column, Index, CreateDateColumn, UpdateDateColumn } from 'typeorm';

export enum IntegrationProvider {
  CUSTOM_WEBHOOK = 'CUSTOM_WEBHOOK',
  SLACK_WEBHOOK = 'SLACK_WEBHOOK',
}

registerEnumType(IntegrationProvider, { name: 'IntegrationProvider' });

@ObjectType()
@Entity('integrations')
export class Integration {
  @Field()
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Field()
  @Index()
  @Column('uuid')
  workspaceId: string;

  @Field(() => IntegrationProvider)
  @Column({ type: 'enum', enum: IntegrationProvider })
  provider: IntegrationProvider;

  @Field({ nullable: true })
  @Column({ nullable: true })
  name?: string;

  @Field()
  @Column()
  endpointUrl: string;

  @Field({ nullable: true })
  @Column({ nullable: true })
  secret?: string;

  @Field(() => [String])
  @Column({ type: 'text', array: true, default: '{}' })
  events: string[];

  @Field()
  @Column({ default: true })
  enabled: boolean;

  @Field({ nullable: true })
  @Column({ type: 'jsonb', nullable: true })
  config?: any;

  @Field()
  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @Field()
  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}