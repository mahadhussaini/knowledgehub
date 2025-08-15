import { Module, HttpModule } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Integration } from './entities/integration.entity';
import { IntegrationsService } from './integrations.service';
import { IntegrationsController } from './integrations.controller';
import { IntegrationsResolver } from './integrations.resolver';

@Module({
  imports: [TypeOrmModule.forFeature([Integration])],
  providers: [IntegrationsService, IntegrationsResolver],
  controllers: [IntegrationsController],
  exports: [IntegrationsService, TypeOrmModule],
})
export class IntegrationsModule {}