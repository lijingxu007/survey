import { Entity, Column } from 'typeorm';
import { BaseEntity } from './base.entity';

export enum USER_ROLE {
  PLATFORM_ADMIN = 'platformAdmin',
  COMPANY_ADMIN = 'companyAdmin',
  USER = 'user',
}

@Entity({ name: 'user' })
export class User extends BaseEntity {
  @Column()
  username: string;

  @Column()
  password: string;

  @Column({ nullable: true })
  companyId: string;

  @Column({ nullable: true, default: USER_ROLE.USER })
  role: string;
}
