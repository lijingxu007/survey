import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Company } from 'src/models/company.entity';
import { User } from 'src/models/user.entity';
import { CompanyService } from './services/company.service';
import { CompanyController } from './controllers/company.controller';
import { UserService } from '../auth/services/user.service';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [TypeOrmModule.forFeature([Company, User]), AuthModule],
  controllers: [CompanyController],
  providers: [CompanyService, UserService],
  exports: [CompanyService],
})
export class CompanyModule {}
