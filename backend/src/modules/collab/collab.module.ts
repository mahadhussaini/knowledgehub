import { Module } from '@nestjs/common';
import { CollabService } from './collab.service';
import { CollabController } from './collab.controller';
import { CollabResolver } from './collab.resolver';
import { PagesModule } from '../pages/pages.module';
import { RealtimeModule } from '../realtime/realtime.module';

@Module({
  imports: [PagesModule, RealtimeModule],
  providers: [CollabService, CollabResolver],
  controllers: [CollabController],
  exports: [CollabService],
})
export class CollabModule {}