import {
  Entity, PrimaryGeneratedColumn, Column,
  CreateDateColumn, UpdateDateColumn, OneToMany,
} from 'typeorm';
import { ComandaItem } from './comanda-item.entity';

export type EstadoComanda = 'pendiente' | 'en_preparacion' | 'listo' | 'entregado' | 'cancelado';

@Entity('comandas')
export class Comanda {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  mesa: number;

  @Column({ length: 100 })
  mesero: string;

  @Column({ default: 'pendiente' })
  estado: EstadoComanda;

  @Column({ nullable: true, type: 'text' })
  notas: string;

  @OneToMany(() => ComandaItem, (item) => item.comanda, { cascade: true, eager: true })
  items: ComandaItem[];

  @CreateDateColumn()
  created_at: Date;

  @UpdateDateColumn()
  updated_at: Date;
}
