import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Workspace } from './entities/workspace.entity';
import { WorkspacesService } from './workspaces.service';
import { WorkspacesController } from './workspaces.controller';
import { WorkspacesResolver } from './workspaces.resolver';
import { UsersModule } from '../users/users.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Workspace]),
    UsersModule,
  ],
  providers: [WorkspacesService, WorkspacesResolver],
  controllers: [WorkspacesController],
  exports: [WorkspacesService, TypeOrmModule],
})
export class WorkspacesModule {} 