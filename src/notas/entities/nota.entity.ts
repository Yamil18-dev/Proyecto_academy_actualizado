import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
  Check,
  type Relation,
} from 'typeorm';
import { Inscripcion } from '../../inscripciones/entities/inscripcione.entity';

@Entity('notas')
@Check('chk_notas_puntaje', 'puntaje >= 0 AND puntaje <= 100') // Coincide con tu SQL
export class Nota {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'int' })
  puntaje: number;

  @Column({ type: 'varchar', length: 255, nullable: true })
  observacion: string;

  @CreateDateColumn({ name: 'creado_en' })
  creado_en: Date;

  @ManyToOne(() => Inscripcion, (inscripcion) => inscripcion.notas, {
    nullable: false,
    onDelete: 'CASCADE',
    onUpdate: 'CASCADE',
  })
  @JoinColumn({ name: 'inscripcion_id' })
  inscripcion: Relation<Inscripcion>;
}
