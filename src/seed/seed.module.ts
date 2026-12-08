import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SeedService } from './seed.service';
import { Usuario } from '../usuarios/entities/usuario.entity';
import { Role } from '../roles/entities/role.entity';
import { Carrera } from '../carrera/entities/carrera.entity';
import { Materia } from '../materias/entities/materia.entity';
@Module({
  imports: [TypeOrmModule.forFeature([Usuario, Role, Carrera, Materia])],
  providers: [SeedService],
})
export class SeedModule {}
