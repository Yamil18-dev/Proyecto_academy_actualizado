import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from '../decorators/roles.decorator.js';
import { RoleEnum } from '../../roles/enums/role.enum.js';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<RoleEnum[]>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );

    // Si la ruta no tiene @Roles(...), se permite el acceso
    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest();

    // Soporta:
    // 1) request.user (cuando implementes JWT Login)
    // 2) Header 'x-user-role' para Thunder Client y pruebas automáticas
    const userRole =
      request.user?.rol?.nombre ||
      request.user?.rol ||
      request.headers['x-user-role'];

    if (!userRole) {
      throw new ForbiddenException(
        'No tienes permisos para acceder a este recurso',
      );
    }

    const hasRole = requiredRoles.includes(userRole as RoleEnum);

    if (!hasRole) {
      throw new ForbiddenException('Permisos insuficientes para esta acción');
    }

    return true;
  }
}
