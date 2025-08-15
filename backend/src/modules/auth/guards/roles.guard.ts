import { CanActivate, ExecutionContext, Injectable, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY, AppRole } from '../decorators/roles.decorator';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<AppRole[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    // HTTP
    if (context.getType<'http'>() === 'http') {
      const req = context.switchToHttp().getRequest();
      const user = req.user;
      if (!user || !user.role) throw new ForbiddenException('No role');
      return requiredRoles.includes(user.role);
    }

    // WS
    if (context.getType<'ws'>() === 'ws') {
      const client = context.switchToWs().getClient();
      const user = client?.data?.user;
      if (!user || !user.role) throw new ForbiddenException('No role');
      return requiredRoles.includes(user.role);
    }

    return true;
  }
}