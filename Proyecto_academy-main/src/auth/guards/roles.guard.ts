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

    if (!requiredRoles) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const headerRole = request.headers['x-user-role'] as string | undefined;

    const activeRole =
      request.user?.rol?.nombre ?? request.user?.role ?? headerRole;

    if (!activeRole) {
      throw new ForbiddenException(
        'No tienes permisos para acceder a este recurso',
      );
    }

    const hasRole = requiredRoles.includes(activeRole as RoleEnum);

    if (!hasRole) {
      throw new ForbiddenException('Permisos insuficientes para esta acción');
    }

    return true;
  }
}