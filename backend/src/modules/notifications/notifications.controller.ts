import { Controller, Get, Param, Patch, Delete, UseGuards, Request, Query, HttpCode, HttpStatus } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { NotificationsService } from './notifications.service';
import { Notification } from './entities/notification.entity';

@Controller('notifications')
@UseGuards(JwtAuthGuard)
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Get()
  async findAll(@Request() req, @Query('unread') unread?: string): Promise<Notification[]> {
    const onlyUnread = unread === 'true';
    return this.notificationsService.findAllForUser(req.user, onlyUnread);
  }

  @Get(':id')
  async findOne(@Param('id') id: string, @Request() req): Promise<Notification> {
    return this.notificationsService.findOne(id, req.user);
  }

  @Patch(':id/read')
  async markRead(@Param('id') id: string, @Request() req): Promise<Notification> {
    return this.notificationsService.markRead(id, req.user);
  }

  @Patch(':id/unread')
  async markUnread(@Param('id') id: string, @Request() req): Promise<Notification> {
    return this.notificationsService.markUnread(id, req.user);
  }

  @Patch('read-all')
  @HttpCode(HttpStatus.OK)
  async markAllRead(@Request() req): Promise<{ affected: number }> {
    const affected = await this.notificationsService.markAllRead(req.user);
    return { affected };
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(@Param('id') id: string, @Request() req): Promise<void> {
    return this.notificationsService.remove(id, req.user);
  }
}