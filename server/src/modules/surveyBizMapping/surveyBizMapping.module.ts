import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SurveyBizMapping } from 'src/models/surveyBizMapping.entity';
import { SurveyBizMappingService } from './services/surveyBizMapping.service';

@Module({
  imports: [TypeOrmModule.forFeature([SurveyBizMapping])],
  providers: [SurveyBizMappingService],
  exports: [SurveyBizMappingService],
})
export class SurveyBizMappingModule {}
