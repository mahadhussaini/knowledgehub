import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { PageRevision } from './entities/page-revision.entity';
import { RevisionsService } from './revisions.service';
import { RevisionsController } from './revisions.controller';
import { RevisionsResolver } from './revisions.resolver';
import { PagesModule } from '../pages/pages.module';
import { UsersModule } from '../users/users.module';

@Module({
	imports: [TypeOrmModule.forFeature([PageRevision]), forwardRef(() => PagesModule), UsersModule],
	providers: [RevisionsService, RevisionsResolver],
	controllers: [RevisionsController],
	exports: [RevisionsService, TypeOrmModule],
})
export class RevisionsModule {}