import { Resolver, Query, Mutation, Args, Context } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';

import { NotificationsService } from './notifications.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { Notification } from './entities/notification.entity';

@Resolver(() => Notification)
@UseGuards(JwtAuthGuard)
export class NotificationsResolver {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Query(() => [Notification])
  async notifications(@Context() context, @Args('unread', { nullable: true }) unread?: boolean): Promise<Notification[]> {
    return this.notificationsService.findAllForUser(context.req.user, !!unread);
  }

  @Query(() => Notification)
  async notification(@Args('id') id: string, @Context() context): Promise<Notification> {
    return this.notificationsService.findOne(id, context.req.user);
  }

  @Mutation(() => Notification)
  async markNotificationRead(@Args('id') id: string, @Context() context): Promise<Notification> {
    return this.notificationsService.markRead(id, context.req.user);
  }

  @Mutation(() => Notification)
  async markNotificationUnread(@Args('id') id: string, @Context() context): Promise<Notification> {
    return this.notificationsService.markUnread(id, context.req.user);
  }

  @Mutation(() => Number)
  async markAllNotificationsRead(@Context() context): Promise<number> {
    return this.notificationsService.markAllRead(context.req.user);
  }

  @Mutation(() => String)
  async deleteNotification(@Args('id') id: string, @Context() context): Promise<string> {
    await this.notificationsService.remove(id, context.req.user);
    return 'Notification deleted';
  }
}