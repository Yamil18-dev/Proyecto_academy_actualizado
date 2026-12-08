import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
  OneToMany,
  type Relation,
} from 'typeorm';
import { Usuario } from '../../usuarios/entities/usuario.entity';
import { Inscripcion } from '../../inscripciones/entities/inscripcione.entity';
import { CarreraMateria } from '../../carrera/entities/carrera-materia.entity';

@Entity('materias')
export class Materia {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ unique: true, length: 20 })
  codigo: string;

  @Column({ length: 100 })
  nombre: string;

  @Column({ type: 'text', nullable: true })
  descripcion: string;

  @Column({ default: true })
  estado: boolean;

  @CreateDateColumn({ name: 'creado_en' })
  creado_en: Date;

  @ManyToOne(() => Usuario, {
    onDelete: 'RESTRICT',
    onUpdate: 'CASCADE',
  })
  @JoinColumn({ name: 'docente_id' })
  docente: Relation<Usuario>;

  @ManyToOne(() => Usuario, {
    onDelete: 'RESTRICT',
    onUpdate: 'CASCADE',
  })
  @JoinColumn({ name: 'creado_por' })
  creador: Relation<Usuario>;

  @OneToMany(() => Inscripcion, (inscripcion) => inscripcion.materia)
  inscripciones: Relation<Inscripcion[]>;

  @OneToMany(() => CarreraMateria, (cm) => cm.materia)
  carreraMaterias: Relation<CarreraMateria[]>;
}
