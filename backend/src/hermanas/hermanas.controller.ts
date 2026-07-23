import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { HermanasService } from './hermanas.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('hermanas')
@UseGuards(JwtAuthGuard)
export class HermanasController {
  constructor(private svc: HermanasService) {}

  @Get()
  findAll() {
    return this.svc.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.svc.findOne(id);
  }
}
