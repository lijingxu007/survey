import {
  Controller,
  Get,
  Post,
  Body,
  Query,
  HttpCode,
  UseGuards,
  Request,
} from '@nestjs/common';

import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { Authentication } from 'src/guards/authentication.guard';
import { AdminGuard } from 'src/guards/admin.guard';

import { EXCEPTION_CODE } from 'src/enums/exceptionCode';
import { HttpException } from 'src/exceptions/httpException';
import { NoPermissionException } from 'src/exceptions/noPermissionException';

import { UserService } from '../services/user.service';
import { GetUserListDto } from '../dto/getUserList.dto';
import { USER_ROLE } from 'src/models/user.entity';
import { CompanyService } from 'src/modules/company/services/company.service';

@ApiTags('user')
@ApiBearerAuth()
@Controller('/api/user')
export class UserController {
  constructor(
    private readonly userService: UserService,
    private readonly companyService: CompanyService,
  ) {}

  @UseGuards(Authentication)
  @Get('/getUserList')
  @HttpCode(200)
  async getUserList(
    @Query()
    queryInfo: GetUserListDto,
    @Request() req,
  ) {
    const { value, error } = GetUserListDto.validate(queryInfo);
    if (error) {
      throw new HttpException('参数有误', EXCEPTION_CODE.PARAMETER_ERROR);
    }

    const userList = await this.userService.getUserListByUsername({
      username: value.username,
      skip: (value.pageIndex - 1) * value.pageSize,
      take: value.pageSize,
      companyId: req.user.companyId,
    });

    return {
      code: 200,
      data: userList.map((item) => {
        return {
          userId: item._id.toString(),
          username: item.username,
        };
      }),
    };
  }

  @UseGuards(Authentication)
  @Get('/getUserInfo')
  async getUserInfo(@Request() req) {
    let companyName = '';
    if (req.user.companyId) {
      const company = await this.companyService.findOneById(req.user.companyId);
      companyName = company?.name || '';
    }
    return {
      code: 200,
      data: {
        userId: req.user._id.toString(),
        username: req.user.username,
        companyId: req.user.companyId,
        companyName,
        role: req.user.role,
      },
    };
  }

  @UseGuards(Authentication, AdminGuard)
  @Post('/create')
  @HttpCode(200)
  async createUser(@Body() body, @Request() req) {
    const { username, password, role } = body;
    if (!username || !password) {
      throw new HttpException('参数有误', EXCEPTION_CODE.PARAMETER_ERROR);
    }
    if (username.length < 3 || username.length > 20) {
      throw new HttpException(
        '账号长度在 3 到 20 个字符',
        EXCEPTION_CODE.PARAMETER_ERROR,
      );
    }
    if (password.length < 6 || password.length > 16) {
      throw new HttpException(
        '密码长度在 6 到 16 个字符',
        EXCEPTION_CODE.PARAMETER_ERROR,
      );
    }

    // 校验角色合法性
    const validRoles = Object.values(USER_ROLE);
    const requestedRole = role || USER_ROLE.USER;
    if (!validRoles.includes(requestedRole)) {
      throw new HttpException('角色不合法', EXCEPTION_CODE.PARAMETER_ERROR);
    }

    // 平台管理员可指定任意公司，公司管理员只能创建本公司用户
    let targetCompanyId = req.user.companyId;
    let targetRole = requestedRole;

    if (req.user.role === USER_ROLE.PLATFORM_ADMIN) {
      // 平台管理员可跨公司创建用户，但禁止通过此接口创建其他平台管理员
      if (targetRole === USER_ROLE.PLATFORM_ADMIN) {
        throw new NoPermissionException('无权创建平台管理员');
      }
      if (body.companyId) {
        targetCompanyId = body.companyId;
      }
    } else {
      // 公司管理员只能创建本公司普通用户
      targetRole = USER_ROLE.USER;
      targetCompanyId = req.user.companyId;
    }

    // 校验目标公司存在
    if (targetCompanyId) {
      const company = await this.companyService.findOneById(targetCompanyId);
      if (!company) {
        throw new HttpException('公司不存在', EXCEPTION_CODE.PARAMETER_ERROR);
      }
    }

    const user = await this.userService.createUserByAdmin({
      username,
      password,
      companyId: targetCompanyId,
      role: targetRole,
    });

    return {
      code: 200,
      data: {
        userId: user._id.toString(),
        username: user.username,
        companyId: user.companyId,
        role: user.role,
      },
    };
  }

  @UseGuards(Authentication, AdminGuard)
  @Get('/list')
  @HttpCode(200)
  async listUsers(@Query() query, @Request() req) {
    const pageIndex = Number(query.pageIndex) || 1;
    const pageSize = Number(query.pageSize) || 10;

    const companyId =
      req.user.role === USER_ROLE.PLATFORM_ADMIN
        ? query.companyId
        : req.user.companyId;

    const { list, count } = await this.userService.getUserList({
      companyId,
      skip: (pageIndex - 1) * pageSize,
      take: pageSize,
    });

    return {
      code: 200,
      data: {
        list: list.map((item) => ({
          userId: item._id.toString(),
          username: item.username,
          companyId: item.companyId,
          role: item.role,
          createdAt: item.createdAt,
        })),
        count,
      },
    };
  }

  @UseGuards(Authentication, AdminGuard)
  @Post('/resetPassword')
  @HttpCode(200)
  async resetPassword(@Body() body, @Request() req) {
    const { userId, newPassword } = body;
    if (
      !userId ||
      !newPassword ||
      newPassword.length < 6 ||
      newPassword.length > 16
    ) {
      throw new HttpException('参数有误', EXCEPTION_CODE.PARAMETER_ERROR);
    }

    const targetUser = await this.userService.getUserById(userId);
    if (!targetUser) {
      throw new HttpException('用户不存在', EXCEPTION_CODE.PARAMETER_ERROR);
    }

    // 平台管理员可以重置任意非平台管理员用户密码
    if (req.user.role === USER_ROLE.PLATFORM_ADMIN) {
      if (targetUser.role === USER_ROLE.PLATFORM_ADMIN) {
        throw new NoPermissionException('无权操作');
      }
      await this.userService.resetPassword(userId, newPassword);
      return {
        code: 200,
        data: true,
      };
    }

    // 公司管理员只能重置本公司普通用户密码
    if (
      targetUser.companyId !== req.user.companyId ||
      targetUser.role !== USER_ROLE.USER
    ) {
      throw new NoPermissionException('无权操作');
    }

    await this.userService.resetPassword(userId, newPassword);

    return {
      code: 200,
      data: true,
    };
  }
}
