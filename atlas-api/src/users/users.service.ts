import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Role } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AuthUser } from '../common/auth-user';
import { UpdateRoleDto } from './dto/update-role.dto';

// password_hash хэзээ ч буцаахгүй (NFR-02)
const SAFE = { id: true, name: true, email: true, role: true, createdAt: true, updatedAt: true } as const;

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  findAll() {
    return this.prisma.user.findMany({ select: SAFE, orderBy: { id: 'asc' } });
  }

  /** Хариуцагч сонгох хязгаарлагдмал жагсаалт: зөвхөн id, name */
  assignees() {
    return this.prisma.user.findMany({ select: { id: true, name: true }, orderBy: { name: 'asc' } });
  }

  async findOne(id: number, requester: AuthUser) {
    if (requester.role !== Role.ADMIN && requester.id !== id) {
      throw new ForbiddenException('You can only view your own profile');
    }
    const user = await this.prisma.user.findUnique({ where: { id }, select: SAFE });
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  async updateRole(id: number, dto: UpdateRoleDto, requester: AuthUser) {
    if (id === requester.id) {
      throw new BadRequestException('You cannot change your own role');
    }
    const exists = await this.prisma.user.findUnique({ where: { id }, select: { id: true } });
    if (!exists) throw new NotFoundException('User not found');
    return this.prisma.user.update({ where: { id }, data: { role: dto.role }, select: SAFE });
  }
}
