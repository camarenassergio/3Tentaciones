import { Controller, Get, Post, Body, Param, UseGuards } from '@nestjs/common';
import { VentasService } from './ventas.service';
import { CreateVentaDto } from './dto/venta.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('ventas')
@UseGuards(JwtAuthGuard)
export class VentasController {
  constructor(private svc: VentasService) {}

  @Post()
  create(@Body() dto: CreateVentaDto) {
    return this.svc.create(dto);
  }

  @Get()
  findAll() {
    return this.svc.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.svc.findOne(id);
  }
}
