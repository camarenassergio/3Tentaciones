import {
  Entity, PrimaryGeneratedColumn, Column,
  CreateDateColumn, OneToMany, ManyToOne, JoinColumn,
} from 'typeorm';
import { DetalleVenta } from './detalle-venta.entity';
import { Comanda } from '../comandas/comanda.entity';

@Entity('ventas')
export class Venta {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ nullable: true })
  comanda_id: string;

  @ManyToOne(() => Comanda)
  @JoinColumn({ name: 'comanda_id' })
  comanda: Comanda;

  @CreateDateColumn()
  fecha: Date;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  total: number;

  @Column({ default: 'efectivo' })
  metodo_pago: 'efectivo' | 'tarjeta' | 'transferencia';

  @Column({ length: 100, nullable: true })
  mesero: string;

  @Column({ type: 'text', nullable: true })
  notas: string;

  @OneToMany(() => DetalleVenta, (detalle) => detalle.venta, { cascade: true, eager: true })
  detalles: DetalleVenta[];
}
