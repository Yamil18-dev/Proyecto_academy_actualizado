import { Module } from '@nestjs/common';
import { MateriasService } from './materias.service.js';
import { MateriasController } from './materias.controller.js';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Materia } from './entities/materia.entity.js';
import { Usuario } from '../usuarios/entities/usuario.entity.js';
@Module({
  imports: [TypeOrmModule.forFeature([Materia, Usuario])],
  controllers: [MateriasController],
  providers: [MateriasService],
  exports: [TypeOrmModule],
})
export class MateriasModule {}
