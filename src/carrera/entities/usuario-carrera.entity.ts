import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
  type Relation,
} from 'typeorm';
import { Usuario } from '../../usuarios/entities/usuario.entity';
import { Carrera } from './carrera.entity';

@Entity('usuario_carrera')
@Unique('uq_usuario_carrera', ['usuario', 'carrera'])
export class UsuarioCarrera {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ default: true })
  estado: boolean;

  @CreateDateColumn({ name: 'creado_en' })
  creado_en: Date;

  @ManyToOne(() => Usuario, (usuario) => usuario.usuarioCarreras, {
    nullable: false,
    onDelete: 'CASCADE',
    onUpdate: 'CASCADE',
  })
  @JoinColumn({ name: 'usuario_id' })
  usuario: Relation<Usuario>;

  @ManyToOne(() => Carrera, (carrera) => carrera.usuarioCarreras, {
    nullable: false,
    onDelete: 'RESTRICT',
    onUpdate: 'CASCADE',
  })
  @JoinColumn({ name: 'carrera_id' })
  carrera: Relation<Carrera>;
}
