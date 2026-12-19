import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
  type Relation,
} from 'typeorm';
import { Carrera } from './carrera.entity';
import { Materia } from '../../materias/entities/materia.entity';

@Entity('carrera_materias')
@Unique('uq_carrera_materia', ['carrera', 'materia'])
export class CarreraMateria {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'int', nullable: true })
  semestre: number;

  @ManyToOne(() => Carrera, (carrera) => carrera.carreraMaterias, {
    nullable: false,
    onDelete: 'CASCADE',
    onUpdate: 'CASCADE',
  })
  @JoinColumn({ name: 'carrera_id' })
  carrera: Relation<Carrera>;

  @ManyToOne(() => Materia, (materia) => materia.carreraMaterias, {
    nullable: false,
    onDelete: 'CASCADE',
    onUpdate: 'CASCADE',
  })
  @JoinColumn({ name: 'materia_id' })
  materia: Relation<Materia>;
}
