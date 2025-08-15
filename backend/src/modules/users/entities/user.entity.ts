import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
  ManyToMany,
  JoinTable,
  Index,
} from 'typeorm';
import { ObjectType, Field, ID, registerEnumType } from '@nestjs/graphql';
import { Exclude } from 'class-transformer';

export enum UserRole {
  ADMIN = 'admin',
  EDITOR = 'editor',
  VIEWER = 'viewer',
}

export enum UserStatus {
  ACTIVE = 'active',
  INACTIVE = 'inactive',
  SUSPENDED = 'suspended',
}

registerEnumType(UserRole, { name: 'UserRole' });
registerEnumType(UserStatus, { name: 'UserStatus' });

@ObjectType()
@Entity('users')
@Index(['email'], { unique: true })
@Index(['username'], { unique: true })
export class User {
  @Field(() => ID)
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Field()
  @Column({ length: 100 })
  firstName: string;

  @Field()
  @Column({ length: 100 })
  lastName: string;

  @Field()
  @Column({ length: 50, unique: true })
  username: string;

  @Field()
  @Column({ unique: true })
  email: string;

  @Exclude()
  @Column()
  password: string;

  @Field({ nullable: true })
  @Column({ nullable: true })
  avatar?: string;

  @Field({ nullable: true })
  @Column({ type: 'text', nullable: true })
  bio?: string;

  @Field(() => UserRole)
  @Column({
    type: 'enum',
    enum: UserRole,
    default: UserRole.VIEWER,
  })
  role: UserRole;

  @Field(() => UserStatus)
  @Column({
    type: 'enum',
    enum: UserStatus,
    default: UserStatus.ACTIVE,
  })
  status: UserStatus;

  @Field({ nullable: true })
  @Column({ nullable: true })
  lastLoginAt?: Date;

  @Field({ nullable: true })
  @Column({ nullable: true })
  emailVerifiedAt?: Date;

  @Field()
  @CreateDateColumn()
  createdAt: Date;

  @Field()
  @UpdateDateColumn()
  updatedAt: Date;

  // Virtual fields
  @Field()
  get fullName(): string {
    return `${this.firstName} ${this.lastName}`;
  }

  @Field()
  get displayName(): string {
    return this.fullName || this.username;
  }

  // Relationships
  @Field(() => [Workspace], { nullable: true })
  @OneToMany(() => Workspace, (workspace) => workspace.owner)
  ownedWorkspaces?: Workspace[];

  @Field(() => [Workspace], { nullable: true })
  @ManyToMany(() => Workspace, (workspace) => workspace.members)
  @JoinTable({
    name: 'workspace_members',
    joinColumn: { name: 'userId', referencedColumnName: 'id' },
    inverseJoinColumn: { name: 'workspaceId', referencedColumnName: 'id' },
  })
  memberWorkspaces?: Workspace[];

  @Field(() => [Page], { nullable: true })
  @OneToMany(() => Page, (page) => page.author)
  authoredPages?: Page[];

  @Field(() => [Comment], { nullable: true })
  @OneToMany(() => Comment, (comment) => comment.author)
  comments?: Comment[];

  // Helper methods
  hasRole(role: UserRole): boolean {
    return this.role === role;
  }

  isAdmin(): boolean {
    return this.role === UserRole.ADMIN;
  }

  isEditor(): boolean {
    return this.role === UserRole.EDITOR || this.role === UserRole.ADMIN;
  }

  canEdit(): boolean {
    return this.status === UserStatus.ACTIVE && this.isEditor();
  }

  canView(): boolean {
    return this.status === UserStatus.ACTIVE;
  }
}

// Import these to avoid circular dependencies
import { Workspace } from '../../workspaces/entities/workspace.entity';
import { Page } from '../../pages/entities/page.entity';
import { Comment } from '../../comments/entities/comment.entity'; 