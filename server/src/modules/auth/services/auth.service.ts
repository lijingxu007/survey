import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { sign, verify, SignOptions } from 'jsonwebtoken';
import { StringValue } from 'ms';
import { UserService } from './user.service';

@Injectable()
export class AuthService {
  constructor(
    private readonly configService: ConfigService,
    private readonly userService: UserService,
  ) {}
  async generateToken({
    _id,
    username,
    companyId,
    role,
  }: {
    _id: string;
    username: string;
    companyId?: string;
    role?: string;
  }) {
    const secret = this.configService.get<string>('XIAOJU_SURVEY_JWT_SECRET');
    const expiresIn: StringValue = this.configService.get<StringValue>(
      'XIAOJU_SURVEY_JWT_EXPIRES_IN',
    );
    const signOptions: SignOptions = {
      expiresIn,
    };
    return sign({ _id, username, companyId, role }, secret, signOptions);
  }

  async verifyToken(token: string) {
    let decoded;
    try {
      decoded = verify(
        token,
        this.configService.get<string>('XIAOJU_SURVEY_JWT_SECRET'),
      );
    } catch (err) {
      throw new Error('用户凭证错误');
    }
    const user = await this.userService.getUserByUsername(decoded.username);
    if (!user) {
      throw new Error('用户不存在');
    }
    // 将 token 中的 companyId 和 role 挂载到 user 对象上
    return {
      ...user,
      companyId: decoded.companyId || user.companyId,
      role: decoded.role || user.role,
    };
  }
}
