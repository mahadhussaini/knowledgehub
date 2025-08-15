import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Page } from './entities/page.entity';
import { PagesService } from './pages.service';
import { PagesController } from './pages.controller';
import { PagesResolver } from './pages.resolver';
import { UsersModule } from '../users/users.module';
import { WorkspacesModule } from '../workspaces/workspaces.module';
import { RevisionsModule } from '../revisions/revisions.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Page]),
    UsersModule,
    WorkspacesModule,
    forwardRef(() => RevisionsModule),
  ],
  providers: [PagesService, PagesResolver],
  controllers: [PagesController],
  exports: [PagesService, TypeOrmModule],
})
export class PagesModule {} 