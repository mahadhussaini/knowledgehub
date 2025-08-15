import { Resolver, Query, Mutation, Args } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { IntegrationsService } from './integrations.service';
import { Integration } from './entities/integration.entity';

@Resolver(() => Integration)
@UseGuards(JwtAuthGuard)
export class IntegrationsResolver {
  constructor(private readonly integrationsService: IntegrationsService) {}

  @Query(() => [Integration])
  async integrationsByWorkspace(@Args('workspaceId') workspaceId: string): Promise<Integration[]> {
    return this.integrationsService.findByWorkspace(workspaceId);
  }

  @Mutation(() => Integration)
  async createIntegration(@Args('input') input: Partial<Integration>): Promise<Integration> {
    return this.integrationsService.create(input);
  }

  @Mutation(() => Integration)
  async updateIntegration(@Args('id') id: string, @Args('input') input: Partial<Integration>): Promise<Integration> {
    return this.integrationsService.update(id, input);
  }

  @Mutation(() => String)
  async deleteIntegration(@Args('id') id: string): Promise<string> {
    await this.integrationsService.remove(id);
    return 'Integration deleted';
  }
}