import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { MongoRepository } from 'typeorm';
import { User, USER_ROLE } from 'src/models/user.entity';
import { HttpException } from 'src/exceptions/httpException';
import { EXCEPTION_CODE } from 'src/enums/exceptionCode';
import { hash256 } from 'src/utils/hash256';
import { ObjectId } from 'mongodb';

@Injectable()
export class UserService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: MongoRepository<User>,
  ) {}

  async createUser(userInfo: {
    username: string;
    password: string;
  }): Promise<User> {
    const existingUser = await this.userRepository.findOne({
      where: { username: userInfo.username },
    });

    if (existingUser) {
      throw new HttpException('该用户已存在', EXCEPTION_CODE.USER_EXISTS);
    }

    const newUser = this.userRepository.create({
      username: userInfo.username,
      password: hash256(userInfo.password),
    });

    return this.userRepository.save(newUser);
  }

  async getUser(userInfo: {
    username: string;
    password: string;
  }): Promise<User | undefined> {
    const user = await this.userRepository.findOne({
      where: {
        username: userInfo.username,
        password: hash256(userInfo.password), // Please handle password hashing here
      },
    });

    return user;
  }

  async getUserByUsername(username) {
    const user = await this.userRepository.findOne({
      where: {
        username: username,
      },
    });

    return user;
  }

  async getUserById(id: string) {
    const user = await this.userRepository.findOne({
      where: {
        _id: new ObjectId(id),
      },
    });

    return user;
  }

  async getUserListByUsername({
    username,
    skip,
    take,
    companyId,
  }: {
    username: string;
    skip: number;
    take: number;
    companyId?: string;
  }) {
    const where: any = {
      username: new RegExp(username),
    };
    if (companyId) {
      where.companyId = companyId;
    }
    const list = await this.userRepository.find({
      where,
      skip,
      take,
      select: ['_id', 'username', 'createdAt', 'companyId'],
    });
    return list;
  }

  async getUserListByIds({
    idList,
    companyId,
  }: {
    idList: string[];
    companyId?: string;
  }) {
    const where: any = {
      _id: {
        $in: idList.map((item) => new ObjectId(item)),
      },
    };
    if (companyId) {
      where.companyId = companyId;
    }
    const list = await this.userRepository.find({
      where,
      select: ['_id', 'username', 'createdAt', 'companyId'],
    });
    return list;
  }

  async createUserByAdmin(userInfo: {
    username: string;
    password: string;
    companyId: string;
    role?: string;
  }): Promise<User> {
    const existingUser = await this.userRepository.findOne({
      where: { username: userInfo.username },
    });

    if (existingUser) {
      throw new HttpException('该用户已存在', EXCEPTION_CODE.USER_EXISTS);
    }

    const newUser = this.userRepository.create({
      username: userInfo.username,
      password: hash256(userInfo.password),
      companyId: userInfo.companyId,
      role: userInfo.role || USER_ROLE.USER,
    });

    return this.userRepository.save(newUser);
  }

  async resetPassword(userId: string, newPassword: string) {
    return this.userRepository.updateOne(
      { _id: new ObjectId(userId) },
      { $set: { password: hash256(newPassword) } },
    );
  }

  async getUserList({
    companyId,
    skip,
    take,
  }: {
    companyId?: string;
    skip: number;
    take: number;
  }) {
    const where: any = {};
    if (companyId) {
      where.companyId = companyId;
    }
    const [list, count] = await this.userRepository.findAndCount({
      where,
      skip,
      take,
      order: { createdAt: -1 },
      select: ['_id', 'username', 'companyId', 'role', 'createdAt'],
    });
    return { list, count };
  }
}
