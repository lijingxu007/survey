import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  HttpCode,
  UseGuards,
  Request,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { Authentication } from 'src/guards/authentication.guard';
import { AdminGuard } from 'src/guards/admin.guard';
import { HttpException } from 'src/exceptions/httpException';
import { EXCEPTION_CODE } from 'src/enums/exceptionCode';
import { CompanyService } from '../services/company.service';
import { UserService } from 'src/modules/auth/services/user.service';

@ApiTags('company')
@ApiBearerAuth()
@UseGuards(Authentication)
@Controller('/api/company')
export class CompanyController {
  constructor(
    private readonly companyService: CompanyService,
    private readonly userService: UserService,
  ) {}

  @UseGuards(AdminGuard)
  @Post()
  @HttpCode(200)
  async create(@Body() body, @Request() req) {
    const { name, code, description } = body;
    if (!name || !code) {
      throw new HttpException(
        '公司名称和编码不能为空',
        EXCEPTION_CODE.PARAMETER_ERROR,
      );
    }

    const existing = await this.companyService.findByCode(code);
    if (existing) {
      throw new HttpException('公司编码已存在', EXCEPTION_CODE.PARAMETER_ERROR);
    }

    const company = await this.companyService.create({
      name,
      code,
      description,
      operator: req.user.username,
      operatorId: req.user._id.toString(),
    });

    return {
      code: 200,
      data: {
        companyId: company._id.toString(),
        name: company.name,
        code: company.code,
      },
    };
  }

  @UseGuards(AdminGuard)
  @Get()
  @HttpCode(200)
  async findAll(@Query() query) {
    const page = Number(query.page) || 1;
    const limit = Number(query.limit) || 10;
    const status = query.status;

    const { list, count } = await this.companyService.findAll({
      page,
      limit,
      status,
    });

    return {
      code: 200,
      data: {
        list: list.map((item) => ({
          companyId: item._id.toString(),
          name: item.name,
          code: item.code,
          description: item.description,
          status: item.status,
          createdAt: item.createdAt,
        })),
        count,
      },
    };
  }

  @UseGuards(AdminGuard)
  @Get(':id')
  @HttpCode(200)
  async findOne(@Param('id') id: string) {
    const company = await this.companyService.findOneById(id);
    if (!company) {
      throw new HttpException('公司不存在', EXCEPTION_CODE.PARAMETER_ERROR);
    }

    // 查询公司下的管理员信息
    const adminList = await this.userService.getUserListByIds({
      idList: company.adminUserIds || [],
    });

    return {
      code: 200,
      data: {
        companyId: company._id.toString(),
        name: company.name,
        code: company.code,
        description: company.description,
        status: company.status,
        adminUsers: adminList.map((u) => ({
          userId: u._id.toString(),
          username: u.username,
        })),
        createdAt: company.createdAt,
      },
    };
  }

  @UseGuards(AdminGuard)
  @Post(':id')
  @HttpCode(200)
  async update(@Param('id') id: string, @Body() body, @Request() req) {
    const { name, description, status } = body;
    const company = await this.companyService.findOneById(id);
    if (!company) {
      throw new HttpException('公司不存在', EXCEPTION_CODE.PARAMETER_ERROR);
    }

    await this.companyService.update(
      id,
      { name, description, status },
      req.user.username,
      req.user._id.toString(),
    );

    return {
      code: 200,
      data: true,
    };
  }

  @UseGuards(AdminGuard)
  @Post(':id/delete')
  @HttpCode(200)
  async delete(@Param('id') id: string, @Request() req) {
    const company = await this.companyService.findOneById(id);
    if (!company) {
      throw new HttpException('公司不存在', EXCEPTION_CODE.PARAMETER_ERROR);
    }

    await this.companyService.delete(
      id,
      req.user.username,
      req.user._id.toString(),
    );

    return {
      code: 200,
      data: true,
    };
  }
}
