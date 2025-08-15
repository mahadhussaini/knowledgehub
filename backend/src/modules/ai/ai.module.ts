import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

import { AiService } from './ai.service';
import { AiController } from './ai.controller';
import { AiResolver } from './ai.resolver';

@Module({
  imports: [ConfigModule],
  providers: [AiService, AiResolver],
  controllers: [AiController],
  exports: [AiService],
})
export class AiModule {}