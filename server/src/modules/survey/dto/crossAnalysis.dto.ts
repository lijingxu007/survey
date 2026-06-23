import { ApiProperty } from '@nestjs/swagger';
import Joi from 'joi';

export class CrossAnalysisDto {
  @ApiProperty({ description: '业务类型', required: true })
  bizType: string;

  @ApiProperty({ description: '业务ID', required: false })
  bizId?: string;

  static validate(data) {
    return Joi.object({
      bizType: Joi.string().required(),
      bizId: Joi.string().allow(''),
    }).validate(data);
  }
}
