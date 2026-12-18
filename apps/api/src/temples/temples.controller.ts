import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser, Public } from '../common/decorators';
import { AuthUser } from '../common/types';
import { TemplesService } from './temples.service';
import { AddStaffDto, CreateTempleDto, TempleQueryDto, UpdateTempleDto } from './dto';

@ApiTags('temples')
@Controller('temples')
export class TemplesController {
  constructor(private temples: TemplesService) {}

  @Public()
  @Get()
  list(@Query() q: TempleQueryDto) {
    return this.temples.list(q);
  }

  @ApiBearerAuth()
  @Get('mine')
  mine(@CurrentUser() u: AuthUser) {
    return this.temples.mine(u);
  }

  @Public()
  @Get(':slug')
  get(@Param('slug') slug: string, @CurrentUser() u?: AuthUser) {
    return this.temples.getBySlug(slug, u);
  }

  @ApiBearerAuth()
  @Post()
  create(@CurrentUser() u: AuthUser, @Body() dto: CreateTempleDto) {
    return this.temples.create(u, dto);
  }

  @ApiBearerAuth()
  @Patch(':id')
  update(@CurrentUser() u: AuthUser, @Param('id') id: string, @Body() dto: UpdateTempleDto) {
    return this.temples.update(u, id, dto);
  }

  @ApiBearerAuth()
  @Get(':id/staff')
  staff(@CurrentUser() u: AuthUser, @Param('id') id: string) {
    return this.temples.listStaff(u, id);
  }

  @ApiBearerAuth()
  @Post(':id/staff')
  addStaff(@CurrentUser() u: AuthUser, @Param('id') id: string, @Body() dto: AddStaffDto) {
    return this.temples.addStaff(u, id, dto);
  }

  @ApiBearerAuth()
  @Delete(':id/staff/:roleId')
  removeStaff(@CurrentUser() u: AuthUser, @Param('id') id: string, @Param('roleId') roleId: string) {
    return this.temples.removeStaff(u, id, roleId);
  }
}
