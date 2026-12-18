import { Body, Controller, Get, Param, Patch, Post, Put } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser, Public } from '../common/decorators';
import { AuthUser } from '../common/types';
import { ServicesService } from './services.service';
import { CreateServiceDto, ReplaceRequirementsDto, UpdateServiceDto } from './dto';

@ApiTags('services')
@Controller()
export class ServicesController {
  constructor(private services: ServicesService) {}

  @Public()
  @Get('service-categories')
  categories() {
    return this.services.categories();
  }

  @Public()
  @Get('temples/:templeId/services')
  list(@Param('templeId') templeId: string) {
    return this.services.listPublic(templeId);
  }

  @ApiBearerAuth()
  @Get('temples/:templeId/services/manage')
  manage(@CurrentUser() u: AuthUser, @Param('templeId') templeId: string) {
    return this.services.listForManage(u, templeId);
  }

  @ApiBearerAuth()
  @Post('temples/:templeId/services')
  create(@CurrentUser() u: AuthUser, @Param('templeId') templeId: string, @Body() dto: CreateServiceDto) {
    return this.services.create(u, templeId, dto);
  }

  @ApiBearerAuth()
  @Patch('services/:id')
  update(@CurrentUser() u: AuthUser, @Param('id') id: string, @Body() dto: UpdateServiceDto) {
    return this.services.update(u, id, dto);
  }

  @ApiBearerAuth()
  @Put('services/:id/requirements')
  requirements(@CurrentUser() u: AuthUser, @Param('id') id: string, @Body() dto: ReplaceRequirementsDto) {
    return this.services.replaceRequirements(u, id, dto.requirements);
  }
}
