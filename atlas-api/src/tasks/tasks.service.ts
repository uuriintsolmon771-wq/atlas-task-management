import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, Role, TaskStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AuthUser } from '../common/auth-user';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { QueryTasksDto } from './dto/query-tasks.dto';

const INCLUDE = {
  assignee: { select: { id: true, name: true } },
  creator: { select: { id: true, name: true } },
} satisfies Prisma.TaskInclude;

type TaskWithUsers = Prisma.TaskGetPayload<{ include: typeof INCLUDE }>;

@Injectable()
export class TasksService {
  constructor(private prisma: PrismaService) {}

  // ---------- эрхийн туслахууд ----------
  private isAdmin(u: AuthUser) {
    return u.role === Role.ADMIN;
  }
  private isCreator(t: { createdBy: number }, u: AuthUser) {
    return t.createdBy === u.id;
  }
  private isAssignee(t: { assignedTo: number | null }, u: AuthUser) {
    return t.assignedTo === u.id;
  }
  private canView(t: { createdBy: number; assignedTo: number | null }, u: AuthUser) {
    return this.isAdmin(u) || this.isCreator(t, u) || this.isAssignee(t, u);
  }
  private canEdit(t: { createdBy: number }, u: AuthUser) {
    return this.isAdmin(u) || this.isCreator(t, u);
  }
  private canChangeStatus(t: { createdBy: number; assignedTo: number | null }, u: AuthUser) {
    return this.canView(t, u);
  }

  /** USER зөвхөн өөрийн үүсгэсэн / хуваарилагдсан даалгаврыг харна */
  private scope(u: AuthUser): Prisma.TaskWhereInput {
    return this.isAdmin(u) ? {} : { OR: [{ createdBy: u.id }, { assignedTo: u.id }] };
  }

  /** Frontend-д товч/хэсэг харуулахад ашиглах эрхийн мэдээлэл (шийдвэрлэх нь backend) */
  private withPermissions(t: TaskWithUsers, u: AuthUser) {
    return {
      ...t,
      permissions: {
        canEdit: this.canEdit(t, u),
        canDelete: this.canEdit(t, u),
        canChangeStatus: this.canChangeStatus(t, u),
      },
    };
  }

  private async assertAssigneeExists(id: number | null | undefined) {
    if (id === null || id === undefined) return;
    const u = await this.prisma.user.findUnique({ where: { id }, select: { id: true } });
    if (!u) throw new BadRequestException(`Assignee with id ${id} does not exist`);
  }

  private async getOrThrow(id: number) {
    const t = await this.prisma.task.findUnique({ where: { id }, include: INCLUDE });
    if (!t) throw new NotFoundException('Task not found');
    return t;
  }

  private toDate(v: string | null | undefined) {
    if (v === undefined) return undefined; // өөрчлөхгүй
    return v === null || v === '' ? null : new Date(v);
  }

  // ---------- use cases ----------
  async create(dto: CreateTaskDto, user: AuthUser) {
    await this.assertAssigneeExists(dto.assignedTo);
    const task = await this.prisma.task.create({
      data: {
        title: dto.title,
        description: dto.description ?? null,
        priority: dto.priority, // undefined бол DB default (MEDIUM)
        dueDate: this.toDate(dto.dueDate) ?? null,
        assignedTo: dto.assignedTo ?? null,
        createdBy: user.id, // body-оос бус JWT-ээс
        // status: үргэлж DB default TODO
      },
      include: INCLUDE,
    });
    return this.withPermissions(task, user);
  }

  async findAll(q: QueryTasksDto, user: AuthUser) {
    const page = q.page ?? 1;
    const limit = q.limit ?? 10;

    const and: Prisma.TaskWhereInput[] = [this.scope(user)];
    if (q.search) and.push({ title: { contains: q.search } });
    if (q.status) and.push({ status: q.status });
    if (q.priority) and.push({ priority: q.priority });
    if (q.assignedTo !== undefined) and.push({ assignedTo: q.assignedTo });
    const where: Prisma.TaskWhereInput = { AND: and };

    const sortBy = q.sortBy ?? 'createdAt';
    const order = q.order ?? 'desc';

    const [total, rows] = await this.prisma.$transaction([
      this.prisma.task.count({ where }),
      this.prisma.task.findMany({
        where,
        include: INCLUDE,
        // id-г хоёрдогч эрэмбэ болгож pagination тогтвортой байлгана
        orderBy: [{ [sortBy]: order } as Prisma.TaskOrderByWithRelationInput, { id: 'desc' }],
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);

    return {
      items: rows.map((t) => this.withPermissions(t, user)),
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    };
  }

  async stats(user: AuthUser) {
    const scope = this.scope(user);
    const countWhere = (extra: Prisma.TaskWhereInput) => this.prisma.task.count({ where: { AND: [scope, extra] } });
    const [total, todo, inProgress, done, overdue] = await Promise.all([
      countWhere({}),
      countWhere({ status: TaskStatus.TODO }),
      countWhere({ status: TaskStatus.IN_PROGRESS }),
      countWhere({ status: TaskStatus.DONE }),
      // хугацаа хэтэрсэн = дуусаагүй + due date өнгөрсөн
      countWhere({ status: { not: TaskStatus.DONE }, dueDate: { lt: new Date() } }),
    ]);
    return { total, todo, inProgress, done, overdue };
  }

  async findOne(id: number, user: AuthUser) {
    const task = await this.getOrThrow(id);
    if (!this.canView(task, user)) throw new ForbiddenException('You do not have access to this task');
    return this.withPermissions(task, user);
  }

  async update(id: number, dto: UpdateTaskDto, user: AuthUser) {
    const task = await this.getOrThrow(id);
    if (!this.canEdit(task, user)) {
      throw new ForbiddenException(
        this.isAssignee(task, user)
          ? 'Assignees can only change the status (PATCH /tasks/:id/status)'
          : 'Only the creator or an ADMIN can edit this task',
      );
    }
    await this.assertAssigneeExists(dto.assignedTo);

    const updated = await this.prisma.task.update({
      where: { id },
      data: {
        title: dto.title,
        description: dto.description,
        status: dto.status,
        priority: dto.priority,
        dueDate: this.toDate(dto.dueDate),
        assignedTo: dto.assignedTo,
      },
      include: INCLUDE,
    });
    return this.withPermissions(updated, user);
  }

  async updateStatus(id: number, status: TaskStatus, user: AuthUser) {
    const task = await this.getOrThrow(id);
    if (!this.canChangeStatus(task, user)) {
      throw new ForbiddenException('You do not have access to this task');
    }
    const updated = await this.prisma.task.update({ where: { id }, data: { status }, include: INCLUDE });
    return this.withPermissions(updated, user);
  }

  async remove(id: number, user: AuthUser) {
    const task = await this.getOrThrow(id);
    if (!this.canEdit(task, user)) {
      throw new ForbiddenException('Only the creator or an ADMIN can delete this task');
    }
    await this.prisma.task.delete({ where: { id } });
    return { message: 'Task deleted', id };
  }
}
