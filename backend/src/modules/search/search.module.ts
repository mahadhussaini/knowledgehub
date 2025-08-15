import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { SearchService } from './search.service';
import { SearchController } from './search.controller';
import { SearchResolver } from './search.resolver';
import { UsersModule } from '../users/users.module';
import { WorkspacesModule } from '../workspaces/workspaces.module';
import { PagesModule } from '../pages/pages.module';
import { CommentsModule } from '../comments/comments.module';
import { AiModule } from '../ai/ai.module';

@Module({
  imports: [
    TypeOrmModule,
    UsersModule,
    WorkspacesModule,
    PagesModule,
    CommentsModule,
    AiModule,
  ],
  providers: [SearchService, SearchResolver],
  controllers: [SearchController],
  exports: [SearchService],
})
export class SearchModule {} 