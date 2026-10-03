import { Column, Entity, PrimaryGeneratedColumn, OneToMany } from 'typeorm';
import { Usuario } from '../../usuarios/entities/usuario.entity.js';
@Entity('Roles')
export class Role {
  @PrimaryGeneratedColumn()
  id: number;
  @Column()
  nombre: string;

  @OneToMany(() => Usuario, (usuario) => usuario.rol)
  usuarios: Usuario[];
}
