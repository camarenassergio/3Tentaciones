import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Comanda, EstadoComanda } from './comanda.entity';
import { CreateComandaDto, UpdateEstadoDto } from './dto/comanda.dto';
import { ComandasGateway } from './comandas.gateway';
import { ProductosService } from '../productos/productos.service';

@Injectable()
export class ComandasService {
  constructor(
    @InjectRepository(Comanda)
    private repo: Repository<Comanda>,
    private gateway: ComandasGateway,
    private productosService: ProductosService,
  ) {}

  /** Crea una nueva comanda y notifica a cocina vía WebSocket */
  async create(dto: CreateComandaDto): Promise<Comanda> {
    const comanda = this.repo.create({
      mesa: dto.mesa,
      mesero: dto.mesero,
      notas: dto.notas,
      estado: 'pendiente',
      items: dto.items.map((i) => ({
        producto_id: i.producto_id,
        cantidad: i.cantidad,
        precio_unitario: i.precio_unitario,
        modificaciones: i.modificaciones ?? [],
        hermana_id: i.hermana_id,
      })),
    });

    const saved = await this.repo.save(comanda);

    // 🔍 Obtener la comanda completa con relaciones pobladas para WebSocket y KDS
    const fullComanda = await this.findOne(saved.id);

    // 🔔 Notificar a cocina, estaciones y dashboard en tiempo real
    this.gateway.notificarNuevaComanda(fullComanda);

    return fullComanda;
  }

  /** Lista comandas activas con productos y categorías cargados */
  findActivas(): Promise<Comanda[]> {
    return this.repo.find({
      where: [{ estado: 'pendiente' }, { estado: 'en_preparacion' }],
      relations: [
        'items',
        'items.producto',
        'items.producto.categoria',
        'items.producto.hermana',
      ],
      order: { created_at: 'ASC' },
    });
  }

  findAll(): Promise<Comanda[]> {
    return this.repo.find({
      relations: [
        'items',
        'items.producto',
        'items.producto.categoria',
        'items.producto.hermana',
      ],
      order: { created_at: 'DESC' },
    });
  }

  async findOne(id: string): Promise<Comanda> {
    const c = await this.repo.findOne({
      where: { id },
      relations: [
        'items',
        'items.producto',
        'items.producto.categoria',
        'items.producto.hermana',
      ],
    });
    if (!c) throw new NotFoundException(`Comanda ${id} no encontrada`);
    return c;
  }

  /** Actualiza el estado de una comanda y notifica en tiempo real */
  async updateEstado(id: string, dto: UpdateEstadoDto): Promise<Comanda> {
    const comanda = await this.findOne(id);
    comanda.estado = dto.estado as EstadoComanda;
    const saved = await this.repo.save(comanda);

    // 🔔 Notificar cambio de estado
    this.gateway.notificarCambioEstado(id, comanda.estado);

    return saved;
  }
}
