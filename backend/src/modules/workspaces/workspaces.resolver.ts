import { Resolver, Query, Mutation, Args, Context, ResolveField, Parent } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';

import { WorkspacesService } from './workspaces.service';
import { CreateWorkspaceDto } from './dto/create-workspace.dto';
import { UpdateWorkspaceDto } from './dto/update-workspace.dto';
import { AddMemberDto } from './dto/add-member.dto';
import { RemoveMemberDto } from './dto/remove-member.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { Workspace } from './entities/workspace.entity';
import { User } from '../users/entities/user.entity';
import { Page } from '../pages/entities/page.entity';

@Resolver(() => Workspace)
@UseGuards(JwtAuthGuard)
export class WorkspacesResolver {
  constructor(private readonly workspacesService: WorkspacesService) {}

  @Query(() => [Workspace])
  async workspaces(@Context() context): Promise<Workspace[]> {
    return this.workspacesService.findAll(context.req.user);
  }

  @Query(() => Workspace)
  async workspace(@Args('id') id: string, @Context() context): Promise<Workspace> {
    return this.workspacesService.findOne(id, context.req.user);
  }

  @Query(() => Workspace)
  async workspaceBySlug(@Args('slug') slug: string, @Context() context): Promise<Workspace> {
    return this.workspacesService.findBySlugWithAccess(slug, context.req.user);
  }

  @Query(() => [Workspace])
  async myWorkspaces(@Context() context): Promise<{ owned: Workspace[]; member: Workspace[] }> {
    return this.workspacesService.getUserWorkspaces(context.req.user);
  }

  @Query(() => [Workspace])
  async publicWorkspaces(): Promise<Workspace[]> {
    return this.workspacesService.getPublicWorkspaces();
  }

  @Query(() => [Workspace])
  async searchWorkspaces(@Args('query') query: string, @Context() context): Promise<Workspace[]> {
    return this.workspacesService.searchWorkspaces(query, context.req.user);
  }

  @Mutation(() => Workspace)
  async createWorkspace(
    @Args('input') createWorkspaceDto: CreateWorkspaceDto,
    @Context() context,
  ): Promise<Workspace> {
    return this.workspacesService.create(createWorkspaceDto, context.req.user);
  }

  @Mutation(() => Workspace)
  async updateWorkspace(
    @Args('id') id: string,
    @Args('input') updateWorkspaceDto: UpdateWorkspaceDto,
    @Context() context,
  ): Promise<Workspace> {
    return this.workspacesService.update(id, updateWorkspaceDto, context.req.user);
  }

  @Mutation(() => String)
  async deleteWorkspace(@Args('id') id: string, @Context() context): Promise<string> {
    await this.workspacesService.remove(id, context.req.user);
    return 'Workspace deleted successfully';
  }

  @Mutation(() => Workspace)
  async archiveWorkspace(@Args('id') id: string, @Context() context): Promise<Workspace> {
    return this.workspacesService.archive(id, context.req.user);
  }

  @Mutation(() => Workspace)
  async restoreWorkspace(@Args('id') id: string, @Context() context): Promise<Workspace> {
    return this.workspacesService.restore(id, context.req.user);
  }

  @Mutation(() => Workspace)
  async addMember(
    @Args('workspaceId') workspaceId: string,
    @Args('input') addMemberDto: AddMemberDto,
    @Context() context,
  ): Promise<Workspace> {
    return this.workspacesService.addMember(workspaceId, addMemberDto, context.req.user);
  }

  @Mutation(() => Workspace)
  async removeMember(
    @Args('workspaceId') workspaceId: string,
    @Args('input') removeMemberDto: RemoveMemberDto,
    @Context() context,
  ): Promise<Workspace> {
    return this.workspacesService.removeMember(workspaceId, removeMemberDto, context.req.user);
  }

  @Query(() => [User])
  async workspaceMembers(@Args('workspaceId') workspaceId: string, @Context() context): Promise<User[]> {
    return this.workspacesService.getMembers(workspaceId, context.req.user);
  }

  @Query(() => Object)
  async workspaceStats(@Args('workspaceId') workspaceId: string, @Context() context): Promise<any> {
    return this.workspacesService.getWorkspaceStats(workspaceId, context.req.user);
  }

  @Mutation(() => String)
  async incrementWorkspaceView(@Args('workspaceId') workspaceId: string): Promise<string> {
    await this.workspacesService.incrementViewCount(workspaceId);
    return 'View count incremented';
  }

  // Resolve fields
  @ResolveField(() => User)
  async owner(@Parent() workspace: Workspace): Promise<User> {
    return workspace.owner;
  }

  @ResolveField(() => [User])
  async members(@Parent() workspace: Workspace): Promise<User[]> {
    return workspace.members || [];
  }

  @ResolveField(() => [Page])
  async pages(@Parent() workspace: Workspace): Promise<Page[]> {
    return workspace.pages || [];
  }

  @ResolveField(() => Boolean)
  async isOwner(@Parent() workspace: Workspace, @Context() context): Promise<boolean> {
    return workspace.ownerId === context.req.user.id;
  }

  @ResolveField(() => Boolean)
  async isMember(@Parent() workspace: Workspace, @Context() context): Promise<boolean> {
    return workspace.members?.some(member => member.id === context.req.user.id) || false;
  }

  @ResolveField(() => Boolean)
  async canEdit(@Parent() workspace: Workspace, @Context() context): Promise<boolean> {
    return workspace.canUserEdit(context.req.user);
  }

  @ResolveField(() => Boolean)
  async canManage(@Parent() workspace: Workspace, @Context() context): Promise<boolean> {
    return workspace.canUserManage(context.req.user);
  }
} 