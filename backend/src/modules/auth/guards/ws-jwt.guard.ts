import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { Socket } from 'socket.io';

@Injectable()
export class WsJwtGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    const client: Socket = context.switchToWs().getClient<Socket>();

    const authHeader = (client.handshake.headers['authorization'] as string) || '';
    const tokenFromHeader = authHeader.startsWith('Bearer ') ? authHeader.substring(7) : undefined;
    const tokenFromAuth = (client.handshake as any).auth?.token as string | undefined;
    const tokenFromQuery = (client.handshake.query?.token as string) || undefined;

    const token = tokenFromHeader || tokenFromAuth || tokenFromQuery;
    if (!token) {
      throw new UnauthorizedException('Missing auth token');
    }

    try {
      const secret = this.configService.get<string>('JWT_SECRET');
      const payload = this.jwtService.verify(token, { secret });
      (client.data as any).user = payload;
      return true;
    } catch (err) {
      throw new UnauthorizedException('Invalid auth token');
    }
  }
}