import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Venta } from './venta.entity';
import { CreateVentaDto } from './dto/venta.dto';

@Injectable()
export class VentasService {
  constructor(
    @InjectRepository(Venta)
    private repo: Repository<Venta>,
  ) {}

  async create(dto: CreateVentaDto): Promise<Venta> {
    const venta = this.repo.create({
      comanda_id: dto.comanda_id,
      total: dto.total,
      metodo_pago: dto.metodo_pago,
      mesero: dto.mesero,
      notas: dto.notas,
      detalles: dto.detalles.map((d) => ({
        producto_id: d.producto_id,
        hermana_id: d.hermana_id,
        cantidad: d.cantidad,
        precio_unitario: d.precio_unitario,
        descuento: d.descuento ?? 0,
      })),
    });

    const saved = await this.repo.save(venta);
    return this.findOne(saved.id);
  }

  findAll(): Promise<Venta[]> {
    return this.repo.find({
      order: { fecha: 'DESC' },
      relations: [
        'detalles',
        'detalles.producto',
        'detalles.producto.categoria',
        'detalles.hermana',
      ],
    });
  }

  async findOne(id: string): Promise<Venta> {
    const v = await this.repo.findOne({
      where: { id },
      relations: [
        'detalles',
        'detalles.producto',
        'detalles.producto.categoria',
        'detalles.hermana',
      ],
    });
    if (!v) throw new NotFoundException(`Venta ${id} no encontrada`);
    return v;
  }
}
