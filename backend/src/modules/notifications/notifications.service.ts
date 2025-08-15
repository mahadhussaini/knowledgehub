import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Notification, NotificationType } from './entities/notification.entity';
import { CreateNotificationDto } from './dto/create-notification.dto';
import { UpdateNotificationDto } from './dto/update-notification.dto';
import { RealtimeService } from '../realtime/realtime.service';
import { User } from '../users/entities/user.entity';

@Injectable()
export class NotificationsService {
  constructor(
    @InjectRepository(Notification)
    private readonly notificationRepository: Repository<Notification>,
    private readonly realtimeService: RealtimeService,
  ) {}

  async create(createDto: CreateNotificationDto): Promise<Notification> {
    const notification = this.notificationRepository.create({
      ...createDto,
      isRead: false,
      readAt: null,
    });
    const saved = await this.notificationRepository.save(notification);

    // Broadcast to user room
    this.realtimeService.notifyUser(saved.userId, 'notification:new', saved);

    return saved;
  }

  async findAllForUser(user: User, onlyUnread = false): Promise<Notification[]> {
    const where: any = { userId: user.id };
    if (onlyUnread) where.isRead = false;

    return this.notificationRepository.find({
      where,
      order: { createdAt: 'DESC' },
      take: 100,
    });
  }

  async findOne(id: string, user: User): Promise<Notification> {
    const notification = await this.notificationRepository.findOne({ where: { id } });
    if (!notification) throw new NotFoundException('Notification not found');
    if (notification.userId !== user.id) throw new ForbiddenException('Not allowed');
    return notification;
  }

  async update(id: string, updateDto: UpdateNotificationDto, user: User): Promise<Notification> {
    const notification = await this.findOne(id, user);
    Object.assign(notification, updateDto);
    if (updateDto.isRead !== undefined) {
      notification.readAt = updateDto.isRead ? new Date() : null;
    }
    const saved = await this.notificationRepository.save(notification);
    return saved;
  }

  async markRead(id: string, user: User): Promise<Notification> {
    const notification = await this.findOne(id, user);
    notification.isRead = true;
    notification.readAt = new Date();
    return this.notificationRepository.save(notification);
  }

  async markUnread(id: string, user: User): Promise<Notification> {
    const notification = await this.findOne(id, user);
    notification.isRead = false;
    notification.readAt = null;
    return this.notificationRepository.save(notification);
  }

  async markAllRead(user: User): Promise<number> {
    const result = await this.notificationRepository.update({ userId: user.id, isRead: false }, { isRead: true, readAt: new Date() });
    return result.affected || 0;
  }

  async remove(id: string, user: User): Promise<void> {
    const notification = await this.findOne(id, user);
    await this.notificationRepository.delete(notification.id);
  }
}