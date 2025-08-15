import { Resolver, Query, Mutation, Args, Context, ResolveField, Parent } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { Roles } from '../auth/decorators/roles.decorator';
import { RolesGuard } from '../auth/guards/roles.guard';

import { UsersService } from './users.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { User } from './entities/user.entity';
import { Workspace } from '../workspaces/entities/workspace.entity';
import { Page } from '../pages/entities/page.entity';

@Resolver(() => User)
@UseGuards(JwtAuthGuard, RolesGuard)
export class UsersResolver {
  constructor(private readonly usersService: UsersService) {}

  @Query(() => [User])
  @Roles('ADMIN')
  async users(): Promise<User[]> {
    return this.usersService.findAll();
  }

  @Query(() => User)
  async user(@Args('id') id: string): Promise<User> {
    return this.usersService.findOne(id);
  }

  @Query(() => [User])
  async searchUsers(@Args('query') query: string): Promise<User[]> {
    return this.usersService.searchUsers(query);
  }

  @Query(() => [User])
  @Roles('ADMIN')
  async activeUsers(): Promise<User[]> {
    return this.usersService.getActiveUsers();
  }

  @Query(() => Object)
  async myWorkspaces(@Context() context): Promise<{ owned: Workspace[]; member: Workspace[] }> {
    return this.usersService.getWorkspaces(context.req.user.id);
  }

  @Mutation(() => User)
  @Roles('ADMIN')
  async createUser(@Args('input') createUserDto: CreateUserDto): Promise<User> {
    return this.usersService.create(createUserDto);
  }

  @Mutation(() => User)
  @Roles('ADMIN')
  async updateUser(@Args('id') id: string, @Args('input') updateUserDto: UpdateUserDto): Promise<User> {
    return this.usersService.update(id, updateUserDto);
  }

  @Mutation(() => String)
  @Roles('ADMIN')
  async deleteUser(@Args('id') id: string): Promise<string> {
    await this.usersService.remove(id);
    return 'User deleted successfully';
  }

  // Resolve fields
  @ResolveField(() => [Workspace])
  async ownedWorkspaces(@Parent() user: User): Promise<Workspace[]> {
    return user.ownedWorkspaces || [];
  }

  @ResolveField(() => [Workspace])
  async memberWorkspaces(@Parent() user: User): Promise<Workspace[]> {
    return user.memberWorkspaces || [];
  }

  @ResolveField(() => [Page])
  async authoredPages(@Parent() user: User): Promise<Page[]> {
    return user.authoredPages || [];
  }

  @ResolveField(() => String)
  async fullName(@Parent() user: User): Promise<string> {
    return user.fullName;
  }

  @ResolveField(() => String)
  async displayName(@Parent() user: User): Promise<string> {
    return user.displayName;
  }
} 