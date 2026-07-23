import {
  Entity, PrimaryGeneratedColumn, Column,
  ManyToOne, JoinColumn,
} from 'typeorm';
import { Comanda } from './comanda.entity';
import { Producto } from '../productos/producto.entity';
import { Hermana } from '../hermanas/hermana.entity';

@Entity('comanda_items')
export class ComandaItem {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  comanda_id: string;

  @ManyToOne(() => Comanda, (c) => c.items, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'comanda_id' })
  comanda: Comanda;

  @Column()
  producto_id: string;

  @ManyToOne(() => Producto)
  @JoinColumn({ name: 'producto_id' })
  producto: Producto;

  @Column()
  cantidad: number;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  precio_unitario: number;

  @Column('text', { array: true, nullable: true })
  modificaciones: string[];

  @Column({ nullable: true })
  hermana_id: string;

  @ManyToOne(() => Hermana)
  @JoinColumn({ name: 'hermana_id' })
  hermana: Hermana;
}
