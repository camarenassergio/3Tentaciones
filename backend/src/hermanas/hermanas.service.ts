import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Hermana } from './hermana.entity';

@Injectable()
export class HermanasService {
  constructor(
    @InjectRepository(Hermana)
    private repo: Repository<Hermana>,
  ) {}

  findAll(): Promise<Hermana[]> {
    return this.repo.find({ where: { activa: true } });
  }

  async findOne(id: string): Promise<Hermana> {
    const h = await this.repo.findOneBy({ id });
    if (!h) throw new NotFoundException(`Hermana ${id} no encontrada`);
    return h;
  }
}
