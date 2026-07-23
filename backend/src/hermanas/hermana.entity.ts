import {
  Entity, PrimaryGeneratedColumn, Column,
  CreateDateColumn, OneToMany,
} from 'typeorm';

@Entity('hermanas')
export class Hermana {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 100 })
  nombre: string;

  @Column({ length: 50 })
  especialidad: 'postres' | 'bebidas' | 'comida';

  @Column({ unique: true, nullable: true })
  email: string;

  @Column({ length: 15, nullable: true })
  telefono: string;

  @Column({ default: true })
  activa: boolean;

  @CreateDateColumn()
  created_at: Date;
}
