import { Controller, Get, Post, Patch, Delete, Param, Body, UseGuards, HttpCode, HttpStatus } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { IntegrationsService } from './integrations.service';
import { Integration } from './entities/integration.entity';

@Controller('integrations')
@UseGuards(JwtAuthGuard)
export class IntegrationsController {
  constructor(private readonly integrationsService: IntegrationsService) {}

  @Get('workspace/:workspaceId')
  async byWorkspace(@Param('workspaceId') workspaceId: string): Promise<Integration[]> {
    return this.integrationsService.findByWorkspace(workspaceId);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  async create(@Body() body: Partial<Integration>): Promise<Integration> {
    return this.integrationsService.create(body);
  }

  @Patch(':id')
  async update(@Param('id') id: string, @Body() body: Partial<Integration>): Promise<Integration> {
    return this.integrationsService.update(id, body);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(@Param('id') id: string): Promise<void> {
    return this.integrationsService.remove(id);
  }
}