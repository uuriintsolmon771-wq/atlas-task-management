import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, Query } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { TasksService } from './tasks.service';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { UpdateStatusDto } from './dto/update-status.dto';
import { QueryTasksDto } from './dto/query-tasks.dto';
import { CurrentUser } from '../auth/current-user.decorator';
import { AuthUser } from '../common/auth-user';

@ApiTags('tasks')
@ApiBearerAuth()
@ApiUnauthorizedResponse({ description: 'Token байхгүй / хүчингүй / хугацаа дууссан' })
@Controller('tasks')
export class TasksController {
  constructor(private tasks: TasksService) {}

  @Post()
  @ApiOperation({ summary: 'Даалгавар үүсгэх (status=TODO, createdBy=JWT)' })
  @ApiBadRequestResponse({ description: 'Validation алдаа / хариуцагч олдсонгүй' })
  create(@Body() dto: CreateTaskDto, @CurrentUser() user: AuthUser) {
    return this.tasks.create(dto, user);
  }

  @Get()
  @ApiOperation({
    summary: 'Жагсаалт: хайлт, шүүлт, эрэмбэ, pagination',
    description: 'ADMIN бүгдийг, USER өөрийн үүсгэсэн/хуваарилагдсаныг харна. Хариу: { items, total, page, limit, totalPages }',
  })
  findAll(@Query() query: QueryTasksDto, @CurrentUser() user: AuthUser) {
    return this.tasks.findAll(query, user);
  }

  // ':id'-ээс өмнө байх ёстой
  @Get('stats')
  @ApiOperation({ summary: 'Dashboard статистик: total, todo, inProgress, done, overdue' })
  stats(@CurrentUser() user: AuthUser) {
    return this.tasks.stats(user);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Дэлгэрэнгүй' })
  @ApiForbiddenResponse({ description: 'Тухайн даалгаварт хандах эрхгүй' })
  @ApiNotFoundResponse()
  findOne(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: AuthUser) {
    return this.tasks.findOne(id, user);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Засварлах (үүсгэгч эсвэл ADMIN)' })
  @ApiForbiddenResponse({ description: 'Үүсгэгч/ADMIN биш' })
  @ApiNotFoundResponse()
  @ApiBadRequestResponse()
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateTaskDto, @CurrentUser() user: AuthUser) {
    return this.tasks.update(id, dto, user);
  }

  @Patch(':id/status')
  @ApiOperation({ summary: 'Төлөв өөрчлөх (ADMIN, үүсгэгч, хариуцагч)' })
  @ApiForbiddenResponse()
  @ApiNotFoundResponse()
  updateStatus(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateStatusDto, @CurrentUser() user: AuthUser) {
    return this.tasks.updateStatus(id, dto.status, user);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Устгах (үүсгэгч эсвэл ADMIN)' })
  @ApiForbiddenResponse({ description: 'Үүсгэгч/ADMIN биш' })
  @ApiNotFoundResponse()
  remove(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: AuthUser) {
    return this.tasks.remove(id, user);
  }
}
