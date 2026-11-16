import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Usuario } from '../../usuarios/entities/usuario.entity'; // ajusta la ruta

@Entity('libros')
export class Libro {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar', length: 150 })
  nombre: string;

  @Column({ type: 'bytea', nullable: true })
  portada: Buffer;

  @Column({ type: 'varchar', length: 255 })
  contenido: string; // Ruta del PDF

  @Column({ type: 'varchar', length: 100 })
  categoria: string;

  @CreateDateColumn({ name: 'creado_en', type: 'timestamp' })
  creadoEn: Date;

  @ManyToOne(() => Usuario, { onUpdate: 'CASCADE', onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'creado_por' })
  creadoPor: Usuario;
}
