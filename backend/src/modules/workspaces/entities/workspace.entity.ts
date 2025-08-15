import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToMany,
  ManyToMany,
  JoinTable,
  Index,
} from 'typeorm';
import { ObjectType, Field, ID, registerEnumType } from '@nestjs/graphql';
import { User } from '../../users/entities/user.entity';
import { Page } from '../../pages/entities/page.entity';

export enum WorkspaceVisibility {
  PUBLIC = 'public',
  PRIVATE = 'private',
  RESTRICTED = 'restricted',
}

export enum WorkspaceStatus {
  ACTIVE = 'active',
  ARCHIVED = 'archived',
  DELETED = 'deleted',
}

registerEnumType(WorkspaceVisibility, { name: 'WorkspaceVisibility' });
registerEnumType(WorkspaceStatus, { name: 'WorkspaceStatus' });

@ObjectType()
@Entity('workspaces')
@Index(['slug'], { unique: true })
@Index(['ownerId'])
export class Workspace {
  @Field(() => ID)
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Field()
  @Column({ length: 100 })
  name: string;

  @Field()
  @Column({ length: 100, unique: true })
  slug: string;

  @Field({ nullable: true })
  @Column({ type: 'text', nullable: true })
  description?: string;

  @Field({ nullable: true })
  @Column({ nullable: true })
  logo?: string;

  @Field({ nullable: true })
  @Column({ nullable: true })
  banner?: string;

  @Field(() => WorkspaceVisibility)
  @Column({
    type: 'enum',
    enum: WorkspaceVisibility,
    default: WorkspaceVisibility.PRIVATE,
  })
  visibility: WorkspaceVisibility;

  @Field(() => WorkspaceStatus)
  @Column({
    type: 'enum',
    enum: WorkspaceStatus,
    default: WorkspaceStatus.ACTIVE,
  })
  status: WorkspaceStatus;

  @Field()
  @Column({ default: false })
  isDefault: boolean;

  @Field()
  @Column({ default: 0 })
  pageCount: number;

  @Field()
  @Column({ default: 0 })
  memberCount: number;

  @Field()
  @Column({ default: 0 })
  viewCount: number;

  @Field()
  @CreateDateColumn()
  createdAt: Date;

  @Field()
  @UpdateDateColumn()
  updatedAt: Date;

  // Relationships
  @Field(() => User)
  @ManyToOne(() => User, (user) => user.ownedWorkspaces, { onDelete: 'CASCADE' })
  owner: User;

  @Field()
  @Column()
  ownerId: string;

  @Field(() => [User], { nullable: true })
  @ManyToMany(() => User, (user) => user.memberWorkspaces)
  @JoinTable({
    name: 'workspace_members',
    joinColumn: { name: 'workspaceId', referencedColumnName: 'id' },
    inverseJoinColumn: { name: 'userId', referencedColumnName: 'id' },
  })
  members?: User[];

  @Field(() => [Page], { nullable: true })
  @OneToMany(() => Page, (page) => page.workspace)
  pages?: Page[];

  // Helper methods
  isPublic(): boolean {
    return this.visibility === WorkspaceVisibility.PUBLIC;
  }

  isPrivate(): boolean {
    return this.visibility === WorkspaceVisibility.PRIVATE;
  }

  isRestricted(): boolean {
    return this.visibility === WorkspaceVisibility.RESTRICTED;
  }

  isActive(): boolean {
    return this.status === WorkspaceStatus.ACTIVE;
  }

  isArchived(): boolean {
    return this.status === WorkspaceStatus.ARCHIVED;
  }

  isDeleted(): boolean {
    return this.status === WorkspaceStatus.DELETED;
  }

  canUserAccess(user: User): boolean {
    // Public workspaces are accessible to everyone
    if (this.isPublic()) return true;

    // Owner has full access
    if (this.ownerId === user.id) return true;

    // Members have access to private/restricted workspaces
    if (this.members?.some(member => member.id === user.id)) return true;

    return false;
  }

  canUserEdit(user: User): boolean {
    // Owner can always edit
    if (this.ownerId === user.id) return true;

    // Editors can edit if they're members
    if (user.isEditor() && this.members?.some(member => member.id === user.id)) {
      return true;
    }

    return false;
  }

  canUserManage(user: User): boolean {
    // Only owner can manage
    return this.ownerId === user.id;
  }
} 