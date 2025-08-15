import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  Request,
  Query,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';

import { WorkspacesService } from './workspaces.service';
import { CreateWorkspaceDto } from './dto/create-workspace.dto';
import { UpdateWorkspaceDto } from './dto/update-workspace.dto';
import { AddMemberDto } from './dto/add-member.dto';
import { RemoveMemberDto } from './dto/remove-member.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { Workspace } from './entities/workspace.entity';
import { User } from '../users/entities/user.entity';

@Controller('workspaces')
@UseGuards(JwtAuthGuard)
export class WorkspacesController {
  constructor(private readonly workspacesService: WorkspacesService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  async create(@Body() createWorkspaceDto: CreateWorkspaceDto, @Request() req): Promise<Workspace> {
    return this.workspacesService.create(createWorkspaceDto, req.user);
  }

  @Get()
  async findAll(@Request() req): Promise<Workspace[]> {
    return this.workspacesService.findAll(req.user);
  }

  @Get('my')
  async getMyWorkspaces(@Request() req): Promise<{ owned: Workspace[]; member: Workspace[] }> {
    return this.workspacesService.getUserWorkspaces(req.user);
  }

  @Get('public')
  async getPublicWorkspaces(): Promise<Workspace[]> {
    return this.workspacesService.getPublicWorkspaces();
  }

  @Get('search')
  async searchWorkspaces(@Query('q') query: string, @Request() req): Promise<Workspace[]> {
    return this.workspacesService.searchWorkspaces(query, req.user);
  }

  @Get(':id')
  async findOne(@Param('id') id: string, @Request() req): Promise<Workspace> {
    return this.workspacesService.findOne(id, req.user);
  }

  @Get('slug/:slug')
  async findBySlug(@Param('slug') slug: string, @Request() req): Promise<Workspace> {
    return this.workspacesService.findBySlugWithAccess(slug, req.user);
  }

  @Patch(':id')
  async update(
    @Param('id') id: string,
    @Body() updateWorkspaceDto: UpdateWorkspaceDto,
    @Request() req,
  ): Promise<Workspace> {
    return this.workspacesService.update(id, updateWorkspaceDto, req.user);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(@Param('id') id: string, @Request() req): Promise<void> {
    return this.workspacesService.remove(id, req.user);
  }

  @Post(':id/archive')
  async archive(@Param('id') id: string, @Request() req): Promise<Workspace> {
    return this.workspacesService.archive(id, req.user);
  }

  @Post(':id/restore')
  async restore(@Param('id') id: string, @Request() req): Promise<Workspace> {
    return this.workspacesService.restore(id, req.user);
  }

  @Post(':id/members')
  async addMember(
    @Param('id') id: string,
    @Body() addMemberDto: AddMemberDto,
    @Request() req,
  ): Promise<Workspace> {
    return this.workspacesService.addMember(id, addMemberDto, req.user);
  }

  @Delete(':id/members')
  async removeMember(
    @Param('id') id: string,
    @Body() removeMemberDto: RemoveMemberDto,
    @Request() req,
  ): Promise<Workspace> {
    return this.workspacesService.removeMember(id, removeMemberDto, req.user);
  }

  @Get(':id/members')
  async getMembers(@Param('id') id: string, @Request() req): Promise<User[]> {
    return this.workspacesService.getMembers(id, req.user);
  }

  @Get(':id/stats')
  async getWorkspaceStats(@Param('id') id: string, @Request() req): Promise<any> {
    return this.workspacesService.getWorkspaceStats(id, req.user);
  }

  @Post(':id/view')
  @HttpCode(HttpStatus.OK)
  async incrementViewCount(@Param('id') id: string): Promise<{ message: string }> {
    await this.workspacesService.incrementViewCount(id);
    return { message: 'View count incremented' };
  }
} 