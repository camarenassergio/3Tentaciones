import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Producto } from './producto.entity';
import { CreateProductoDto, UpdateProductoDto } from './dto/producto.dto';

@Injectable()
export class ProductosService {
  constructor(
    @InjectRepository(Producto)
    private repo: Repository<Producto>,
  ) {}

  findAll(categoria?: string): Promise<Producto[]> {
    const where: any = {};
    if (categoria) where.categoria_id = categoria;
    return this.repo.find({
      where,
      relations: ['hermana'],
      order: { nombre: 'ASC' },
    });
  }

  findDisponibles(categoria?: string): Promise<Producto[]> {
    const where: any = { disponible: true };
    if (categoria) where.categoria_id = categoria;
    return this.repo.find({ where, relations: ['hermana'], order: { nombre: 'ASC' } });
  }

  async findOne(id: string): Promise<Producto> {
    const p = await this.repo.findOne({ where: { id }, relations: ['hermana'] });
    if (!p) throw new NotFoundException(`Producto ${id} no encontrado`);
    return p;
  }

  async create(dto: CreateProductoDto): Promise<Producto> {
    const prod = this.repo.create({
      ...dto,
      disponible: dto.disponible ?? true,
      tiempo_preparacion_min: dto.tiempo_preparacion_min ?? 5,
    });
    return this.repo.save(prod);
  }

  async update(id: string, dto: UpdateProductoDto): Promise<Producto> {
    const p = await this.findOne(id);
    Object.assign(p, dto);
    return this.repo.save(p);
  }

  async remove(id: string): Promise<{ success: boolean }> {
    const p = await this.findOne(id);
    await this.repo.remove(p);
    return { success: true };
  }

  async toggleDisponible(id: string): Promise<Producto> {
    const p = await this.findOne(id);
    p.disponible = !p.disponible;
    return this.repo.save(p);
  }
}
