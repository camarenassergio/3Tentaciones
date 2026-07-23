import {
  Controller, Get, Post, Patch,
  Body, Param, UseGuards,
} from '@nestjs/common';
import { ComandasService } from './comandas.service';
import { CreateComandaDto, UpdateEstadoDto } from './dto/comanda.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('comandas')
@UseGuards(JwtAuthGuard)
export class ComandasController {
  constructor(private svc: ComandasService) {}

  /** POST /api/comandas — Crear nueva comanda */
  @Post()
  create(@Body() dto: CreateComandaDto) {
    return this.svc.create(dto);
  }

  /** GET /api/comandas — Todas las comandas */
  @Get()
  findAll() {
    return this.svc.findAll();
  }

  /** GET /api/comandas/activas — Solo pendientes + en preparación (para cocina) */
  @Get('activas')
  findActivas() {
    return this.svc.findActivas();
  }

  /** GET /api/comandas/:id */
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.svc.findOne(id);
  }

  /** PATCH /api/comandas/:id/estado — Cambiar estado (cocina) */
  @Patch(':id/estado')
  updateEstado(@Param('id') id: string, @Body() dto: UpdateEstadoDto) {
    return this.svc.updateEstado(id, dto);
  }
}
