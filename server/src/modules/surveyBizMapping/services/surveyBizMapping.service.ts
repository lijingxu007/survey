import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { MongoRepository } from 'typeorm';
import { SurveyBizMapping } from 'src/models/surveyBizMapping.entity';

interface CreateMappingParams {
  surveyId: string;
  bizType: string;
  bizId: string;
  bizData?: Record<string, any>;
  companyId?: string;
}

@Injectable()
export class SurveyBizMappingService {
  constructor(
    @InjectRepository(SurveyBizMapping)
    private surveyBizMappingRepository: MongoRepository<SurveyBizMapping>,
  ) {}

  async create(params: CreateMappingParams) {
    const entity = this.surveyBizMappingRepository.create({
      ...params,
      bizData: params.bizData || {},
    });
    return this.surveyBizMappingRepository.save(entity);
  }

  async findBySurveyId(surveyId: string) {
    return this.surveyBizMappingRepository.findOne({
      where: { surveyId },
    });
  }

  async findByBizId(bizType: string, bizId: string, companyId?: string) {
    const where: any = { bizType, bizId };
    if (companyId) {
      where.companyId = companyId;
    }
    return this.surveyBizMappingRepository.findOne({ where });
  }

  async findByBizType(bizType: string, companyId?: string) {
    const where: any = { bizType };
    if (companyId) {
      where.companyId = companyId;
    }
    return this.surveyBizMappingRepository.find({ where });
  }

  async findBySurveyIds(surveyIds: string[]) {
    if (!surveyIds.length) {
      return [];
    }
    return this.surveyBizMappingRepository.find({
      where: {
        surveyId: {
          $in: surveyIds,
        },
      },
    });
  }

  async updateBizData(surveyId: string, bizData: Record<string, any>) {
    return this.surveyBizMappingRepository.updateOne(
      { surveyId },
      { $set: { bizData, updatedAt: new Date() } },
    );
  }

  async deleteBySurveyId(surveyId: string) {
    return this.surveyBizMappingRepository.deleteOne({ surveyId });
  }
}
