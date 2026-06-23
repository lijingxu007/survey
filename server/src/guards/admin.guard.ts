import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import { NoPermissionException } from '../exceptions/noPermissionException';
import { USER_ROLE } from 'src/models/user.entity';

@Injectable()
export class AdminGuard implements CanActivate {
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user) {
      throw new NoPermissionException('请登录');
    }

    if (
      user.role === USER_ROLE.PLATFORM_ADMIN ||
      user.role === USER_ROLE.COMPANY_ADMIN
    ) {
      return true;
    }

    throw new NoPermissionException('无权操作，需要管理员权限');
  }
}
