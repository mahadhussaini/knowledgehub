import { UseGuards, Logger } from '@nestjs/common';
import { WebSocketGateway, WebSocketServer, OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect, SubscribeMessage, MessageBody, ConnectedSocket } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';

import { WsJwtGuard } from '../auth/guards/ws-jwt.guard';
import { RealtimeService } from './realtime.service';

@WebSocketGateway({
  cors: { origin: '*', credentials: true },
  transports: ['websocket', 'polling'],
  namespace: '/ws',
})
@UseGuards(WsJwtGuard)
export class RealtimeGateway implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer() server: Server;
  private readonly logger = new Logger(RealtimeGateway.name);

  constructor(
    private readonly realtimeService: RealtimeService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  afterInit(server: Server) {
    this.realtimeService.setServer(server);
    this.logger.log('Realtime Gateway initialized');
  }

  handleConnection(client: Socket) {
    const user = (client.data as any).user;
    if (user?.sub) {
      // Join a personal room for user notifications
      client.join(`user:${user.sub}`);
      this.logger.log(`Client connected: ${client.id} user:${user.sub}`);
    } else {
      this.logger.warn(`Client connected without user payload: ${client.id}`);
    }
  }

  handleDisconnect(client: Socket) {
    const user = (client.data as any).user;
    this.logger.log(`Client disconnected: ${client.id} user:${user?.sub || 'unknown'}`);
  }

  @SubscribeMessage('joinWorkspace')
  async joinWorkspace(@ConnectedSocket() client: Socket, @MessageBody() data: { workspaceId: string }) {
    client.join(`workspace:${data.workspaceId}`);
    client.emit('joinedWorkspace', { workspaceId: data.workspaceId });
  }

  @SubscribeMessage('leaveWorkspace')
  async leaveWorkspace(@ConnectedSocket() client: Socket, @MessageBody() data: { workspaceId: string }) {
    client.leave(`workspace:${data.workspaceId}`);
    client.emit('leftWorkspace', { workspaceId: data.workspaceId });
  }

  @SubscribeMessage('joinPage')
  async joinPage(@ConnectedSocket() client: Socket, @MessageBody() data: { pageId: string }) {
    client.join(`page:${data.pageId}`);
    client.emit('joinedPage', { pageId: data.pageId });
    client.to(`page:${data.pageId}`).emit('presence:update', { pageId: data.pageId, userId: (client.data as any).user?.sub, state: 'joined' });
  }

  @SubscribeMessage('leavePage')
  async leavePage(@ConnectedSocket() client: Socket, @MessageBody() data: { pageId: string }) {
    client.leave(`page:${data.pageId}`);
    client.emit('leftPage', { pageId: data.pageId });
    client.to(`page:${data.pageId}`).emit('presence:update', { pageId: data.pageId, userId: (client.data as any).user?.sub, state: 'left' });
  }

  @SubscribeMessage('typing')
  async typing(@ConnectedSocket() client: Socket, @MessageBody() data: { pageId: string; isTyping: boolean; range?: any }) {
    client.to(`page:${data.pageId}`).emit('typing', { userId: (client.data as any).user?.sub, ...data });
  }

  @SubscribeMessage('comment:new')
  async newComment(@ConnectedSocket() client: Socket, @MessageBody() data: { pageId: string; commentId: string }) {
    this.server.to(`page:${data.pageId}`).emit('comment:new', data);
  }

  @SubscribeMessage('page:update')
  async pageUpdate(@ConnectedSocket() client: Socket, @MessageBody() data: { pageId: string; patch: any; version?: number }) {
    client.to(`page:${data.pageId}`).emit('page:update', { userId: (client.data as any).user?.sub, ...data });
  }

  @SubscribeMessage('workspace:event')
  async workspaceEvent(@ConnectedSocket() client: Socket, @MessageBody() data: { workspaceId: string; type: string; payload: any }) {
    this.server.to(`workspace:${data.workspaceId}`).emit('workspace:event', data);
  }
}