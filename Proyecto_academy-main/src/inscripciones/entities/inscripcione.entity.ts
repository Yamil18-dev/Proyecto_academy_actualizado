import {
  Entity,
  PrimaryGeneratedColumn,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
  Unique,
  OneToMany,
  type Relation,
} from 'typeorm';
import { Usuario } from '../../usuarios/entities/usuario.entity';
import { Materia } from '../../materias/entities/materia.entity';
import { Nota } from '../../notas/entities/nota.entity';

@Entity('inscripciones')
@Unique(['estudiante', 'materia'])
export class Inscripcion {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => Usuario, { onDelete: 'CASCADE', onUpdate: 'CASCADE' })
  @JoinColumn({ name: 'estudiante_id' })
  estudiante: Relation<Usuario>;

  @ManyToOne(() => Materia, { onDelete: 'CASCADE', onUpdate: 'CASCADE' })
  @JoinColumn({ name: 'materia_id' })
  materia: Relation<Materia>;

  @OneToMany(() => Nota, (nota) => nota.inscripcion)
  notas: Relation<Nota[]>;

  @CreateDateColumn({ name: 'creado_en' })
  creado_en: Date;
}
