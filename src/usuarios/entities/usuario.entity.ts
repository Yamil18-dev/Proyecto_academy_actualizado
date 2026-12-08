import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  OneToMany,
  type Relation,
} from 'typeorm';
import { Libro } from '../../libros/entities/libro.entity';
import { Role } from '../../roles/entities/role.entity.js';
import { UsuarioCarrera } from '../../carrera/entities/usuario-carrera.entity.js';

@Entity('Usuarios')
export class Usuario {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  nombre: string;

  @Column()
  email: string;

  @Column()
  password: string;

  @Column()
  estado: boolean;

  @Column()
  creado_en: Date;

  @ManyToOne(() => Role, (rol) => rol.usuarios, {
    onDelete: 'RESTRICT',
    onUpdate: 'CASCADE',
  })
  @JoinColumn({ name: 'rol_id' })
  rol: Relation<Role>;

  @OneToMany(() => Libro, (libro) => libro.creadoPor)
  libros: Libro[];

  @OneToMany(() => UsuarioCarrera, (uc) => uc.usuario)
  usuarioCarreras: Relation<UsuarioCarrera[]>;
}
