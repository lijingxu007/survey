import { Entity, Column } from 'typeorm';
import { BaseEntity } from './base.entity';

@Entity({ name: 'surveyBizMapping' })
export class SurveyBizMapping extends BaseEntity {
  @Column()
  surveyId: string;

  @Column()
  bizType: string;

  @Column()
  bizId: string;

  @Column('jsonb')
  bizData: Record<string, any>;

  @Column({ nullable: true })
  companyId: string;
}
