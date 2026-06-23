import { Module } from '@nestjs/common';
import { UserService } from './services/user.service';
import { AuthService } from './services/auth.service';
import { CaptchaService } from './services/captcha.service';

import { AuthController } from './controllers/auth.controller';
import { UserController } from './controllers/user.controller';

import { User } from 'src/models/user.entity';
import { Captcha } from 'src/models/captcha.entity';
import { Company } from 'src/models/company.entity';
import { CompanyService } from 'src/modules/company/services/company.service';

import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';

@Module({
  imports: [TypeOrmModule.forFeature([User, Captcha, Company]), ConfigModule],
  controllers: [AuthController, UserController],
  providers: [UserService, AuthService, CaptchaService, CompanyService],
  exports: [UserService, AuthService],
})
export class AuthModule {}
