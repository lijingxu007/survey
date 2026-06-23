import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { MongoRepository } from 'typeorm';
import { Company } from 'src/models/company.entity';
import { ObjectId } from 'mongodb';

@Injectable()
export class CompanyService {
  constructor(
    @InjectRepository(Company)
    private readonly companyRepository: MongoRepository<Company>,
  ) {}

  async create(company: {
    name: string;
    code: string;
    description?: string;
    operator: string;
    operatorId: string;
  }): Promise<Company> {
    const newCompany = this.companyRepository.create({
      ...company,
      description: company.description || '',
      status: 'active',
      adminUserIds: [],
      isDeleted: false,
    });
    return this.companyRepository.save(newCompany);
  }

  async findOneById(id: string): Promise<Company | undefined> {
    return this.companyRepository.findOne({
      where: { _id: new ObjectId(id), isDeleted: { $ne: true } },
    });
  }

  async findByCode(code: string): Promise<Company | undefined> {
    return this.companyRepository.findOne({
      where: { code, isDeleted: { $ne: true } },
    });
  }

  async findAll({
    page,
    limit,
    status,
  }: {
    page: number;
    limit: number;
    status?: string;
  }) {
    const skip = (page - 1) * limit;
    const where: any = { isDeleted: { $ne: true } };
    if (status) {
      where.status = status;
    }
    const [list, count] = await this.companyRepository.findAndCount({
      where,
      skip,
      take: limit,
      order: { createdAt: -1 },
    });
    return { list, count };
  }

  async update(
    id: string,
    company: Partial<Company>,
    operator: string,
    operatorId: string,
  ) {
    return this.companyRepository.updateOne(
      { _id: new ObjectId(id) },
      {
        $set: {
          ...company,
          operator,
          operatorId,
          updatedAt: new Date(),
        },
      },
    );
  }

  async delete(id: string, operator: string, operatorId: string) {
    return this.companyRepository.updateOne(
      { _id: new ObjectId(id) },
      {
        $set: {
          isDeleted: true,
          deletedAt: new Date(),
          operator,
          operatorId,
        },
      },
    );
  }
}
