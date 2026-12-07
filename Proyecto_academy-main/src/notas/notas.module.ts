import { Module } from '@nestjs/common';
import { NotasService } from './notas.service.js';
import { NotasController } from './notas.controller.js';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Nota } from './entities/nota.entity.js';
import { Inscripcion } from '../inscripciones/entities/inscripcione.entity.js';
@Module({
  imports: [TypeOrmModule.forFeature([Nota, Inscripcion])],
  controllers: [NotasController],
  providers: [NotasService],
  exports: [TypeOrmModule],
})
export class NotasModule {}
