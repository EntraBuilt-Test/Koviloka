import { Body, Controller, Get, Module, Param, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators';
import { AuthUser } from '../common/types';
import { BookingsService } from './bookings.service';
import { CancelDto, CreateBookingDto, RejectDto, TempleBookingsQuery } from './dto';

@ApiTags('bookings')
@ApiBearerAuth()
@Controller()
export class BookingsController {
  constructor(private bookings: BookingsService) {}

  @Post('bookings')
  create(@CurrentUser() u: AuthUser, @Body() dto: CreateBookingDto) {
    return this.bookings.create(u, dto);
  }

  @Get('me/bookings')
  mine(@CurrentUser() u: AuthUser) {
    return this.bookings.myBookings(u);
  }

  @Get('bookings/:reference')
  get(@CurrentUser() u: AuthUser, @Param('reference') reference: string) {
    return this.bookings.getForUser(u, reference);
  }

  @Post('bookings/:reference/cancel')
  cancel(@CurrentUser() u: AuthUser, @Param('reference') reference: string, @Body() dto: CancelDto) {
    return this.bookings.cancelByDevotee(u, reference, dto.reason);
  }

  @Get('temples/:templeId/bookings')
  forTemple(@CurrentUser() u: AuthUser, @Param('templeId') templeId: string, @Query() q: TempleBookingsQuery) {
    return this.bookings.listForTemple(u, templeId, q.date, q.status);
  }

  @Post('bookings/id/:id/confirm')
  confirm(@CurrentUser() u: AuthUser, @Param('id') id: string) {
    return this.bookings.confirm(u, id);
  }

  @Post('bookings/id/:id/reject')
  reject(@CurrentUser() u: AuthUser, @Param('id') id: string, @Body() dto: RejectDto) {
    return this.bookings.reject(u, id, dto.reason);
  }
}

@Module({ controllers: [BookingsController], providers: [BookingsService], exports: [BookingsService] })
export class BookingsModule {}
