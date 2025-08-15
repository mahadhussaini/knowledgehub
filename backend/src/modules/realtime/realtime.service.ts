import { Injectable } from '@nestjs/common';
import { Server } from 'socket.io';

@Injectable()
export class RealtimeService {
  private io: Server | null = null;

  setServer(io: Server): void {
    this.io = io;
  }

  broadcastToWorkspace(workspaceId: string, event: string, payload: any): void {
    if (!this.io) return;
    this.io.to(`workspace:${workspaceId}`).emit(event, payload);
  }

  broadcastToPage(pageId: string, event: string, payload: any): void {
    if (!this.io) return;
    this.io.to(`page:${pageId}`).emit(event, payload);
  }

  notifyUser(userId: string, event: string, payload: any): void {
    if (!this.io) return;
    this.io.to(`user:${userId}`).emit(event, payload);
  }
}