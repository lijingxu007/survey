import { Entity, Column } from 'typeorm';
import { BaseEntity } from './base.entity';

@Entity({ name: 'company' })
export class Company extends BaseEntity {
  @Column()
  name: string;

  @Column()
  code: string;

  @Column()
  description: string;

  @Column()
  status: string; // active, inactive

  @Column()
  adminUserIds: string[];

  @Column()
  operator: string;

  @Column()
  operatorId: string;

  @Column()
  isDeleted: boolean;

  @Column()
  deletedAt: Date;
}
