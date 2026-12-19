import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  OneToMany,
  type Relation,
} from 'typeorm';

import { UsuarioCarrera } from './usuario-carrera.entity';
import { CarreraMateria } from './carrera-materia.entity';

@Entity('carrera')
export class Carrera {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar', length: 120, unique: true })
  nombre: string;

  @Column({ type: 'text', nullable: true })
  descripcion: string;

  @Column({ type: 'boolean', default: true })
  estado: boolean;

  @CreateDateColumn({ name: 'creado_en', type: 'timestamp' })
  creadoEn: Date;

  @OneToMany(() => UsuarioCarrera, (uc) => uc.carrera)
  usuarioCarreras: Relation<UsuarioCarrera[]>;

  @OneToMany(() => CarreraMateria, (cm) => cm.carrera)
  carreraMaterias: Relation<CarreraMateria[]>;
}
