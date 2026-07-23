import {
  Entity, PrimaryGeneratedColumn, Column,
  CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn,
} from 'typeorm';
import { Hermana } from '../hermanas/hermana.entity';
import { Categoria } from './categoria.entity';

@Entity('productos')
export class Producto {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 200 })
  nombre: string;

  @Column({ nullable: true, type: 'text' })
  descripcion: string;

  @Column({ nullable: true })
  categoria_id: string;

  @ManyToOne(() => Categoria)
  @JoinColumn({ name: 'categoria_id' })
  categoria: Categoria;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  precio_venta: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  costo_insumos: number;

  @Column({ default: 10 })
  tiempo_preparacion_min: number;

  @Column({ nullable: true, length: 500 })
  imagen_url: string;

  @Column({ default: true })
  disponible: boolean;

  @Column({ nullable: true })
  hermana_id: string;

  @ManyToOne(() => Hermana)
  @JoinColumn({ name: 'hermana_id' })
  hermana: Hermana;

  @CreateDateColumn()
  created_at: Date;

  @UpdateDateColumn()
  updated_at: Date;
}
