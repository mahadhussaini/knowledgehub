import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Integration, IntegrationProvider } from './entities/integration.entity';

@Injectable()
export class IntegrationsService {
  constructor(
    @InjectRepository(Integration) private readonly integrationRepo: Repository<Integration>,
  ) {}

  async create(data: Partial<Integration>): Promise<Integration> {
    const integration = this.integrationRepo.create({ ...data, enabled: true });
    return this.integrationRepo.save(integration);
  }

  async update(id: string, data: Partial<Integration>): Promise<Integration> {
    const current = await this.integrationRepo.findOne({ where: { id } });
    if (!current) throw new NotFoundException('Integration not found');
    Object.assign(current, data);
    return this.integrationRepo.save(current);
  }

  async remove(id: string): Promise<void> {
    await this.integrationRepo.delete(id);
  }

  async findByWorkspace(workspaceId: string): Promise<Integration[]> {
    return this.integrationRepo.find({ where: { workspaceId, enabled: true } });
  }

  async findOne(id: string): Promise<Integration | null> {
    return this.integrationRepo.findOne({ where: { id } });
  }

  async emitEvent(workspaceId: string, event: string, payload: any): Promise<void> {
    const targets = await this.findByWorkspace(workspaceId);
    const enabled = targets.filter(t => t.enabled && t.events.includes(event));

    await Promise.all(
      enabled.map(async integ => {
        // minimal POST webhook
        try {
          await fetch(integ.endpointUrl, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              ...(integ.secret ? { 'X-Webhook-Secret': integ.secret } : {}),
            },
            body: JSON.stringify({ event, payload, provider: integ.provider }),
          });
        } catch {}
      })
    );
  }
}