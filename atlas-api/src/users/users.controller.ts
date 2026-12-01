import { Body, Controller, Get, Param, ParseIntPipe, Patch } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { UsersService } from './users.service';
import { UpdateRoleDto } from './dto/update-role.dto';
import { Roles } from '../auth/roles.decorator';
import { CurrentUser } from '../auth/current-user.decorator';
import { AuthUser } from '../common/auth-user';

@ApiTags('users')
@ApiBearerAuth()
@ApiUnauthorizedResponse({ description: 'Token байхгүй / хүчингүй' })
@Controller('users')
export class UsersController {
  constructor(private users: UsersService) {}

  @Roles(Role.ADMIN)
  @Get()
  @ApiOperation({ summary: 'Бүх хэрэглэгч (ADMIN)' })
  @ApiForbiddenResponse({ description: 'ADMIN биш' })
  findAll() {
    return this.users.findAll();
  }

  // ЭНЭ route нь ':id'-ээс өмнө байх ёстой
  @Get('assignees')
  @ApiOperation({ summary: 'Хариуцагч сонгох жагсаалт (id, name)' })
  assignees() {
    return this.users.assignees();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Хэрэглэгчийн мэдээлэл (ADMIN эсвэл өөрөө)' })
  @ApiForbiddenResponse({ description: 'Бусдын мэдээлэл' })
  @ApiNotFoundResponse()
  findOne(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: AuthUser) {
    return this.users.findOne(id, user);
  }

  @Roles(Role.ADMIN)
  @Patch(':id/role')
  @ApiOperation({ summary: 'Эрх өөрчлөх (ADMIN)' })
  @ApiForbiddenResponse({ description: 'ADMIN биш' })
  @ApiNotFoundResponse()
  updateRole(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateRoleDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.users.updateRole(id, dto, user);
  }
}
