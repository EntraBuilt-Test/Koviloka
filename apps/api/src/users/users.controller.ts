import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { EntityKind } from '@prisma/client';
import { CurrentUser } from '../common/decorators';
import { AuthUser } from '../common/types';
import { UsersService } from './users.service';
import { ProfileDto, UpdateMeDto, UpdateProfileDto } from './dto';

@ApiTags('me')
@ApiBearerAuth()
@Controller('me')
export class UsersController {
  constructor(private users: UsersService) {}

  @Get()
  me(@CurrentUser() u: AuthUser) {
    return this.users.me(u.id);
  }

  @Patch()
  update(@CurrentUser() u: AuthUser, @Body() dto: UpdateMeDto) {
    return this.users.updateMe(u.id, dto);
  }

  @Post('deletion-request')
  deletion(@CurrentUser() u: AuthUser) {
    return this.users.requestDeletion(u.id);
  }

  @Get('profiles')
  profiles(@CurrentUser() u: AuthUser, @Query('kind') kind?: EntityKind) {
    return this.users.listProfiles(u.id, kind);
  }

  @Post('profiles')
  createProfile(@CurrentUser() u: AuthUser, @Body() dto: ProfileDto) {
    return this.users.createProfile(u.id, dto);
  }

  @Patch('profiles/:id')
  updateProfile(@CurrentUser() u: AuthUser, @Param('id') id: string, @Body() dto: UpdateProfileDto) {
    return this.users.updateProfile(u.id, id, dto);
  }

  @Delete('profiles/:id')
  archiveProfile(@CurrentUser() u: AuthUser, @Param('id') id: string) {
    return this.users.archiveProfile(u.id, id);
  }
}
