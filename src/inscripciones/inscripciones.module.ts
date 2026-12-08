import { Module } from '@nestjs/common';
import { InscripcionesService } from './inscripciones.service';
import { InscripcionesController } from './inscripciones.controller';
import { Inscripcion } from './entities/inscripcione.entity';
import { Usuario } from '../usuarios/entities/usuario.entity';
import { Materia } from '../materias/entities/materia.entity';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CarreraModule } from '../carrera/carrera.module';
import { UsuarioCarrera } from '../carrera/entities/usuario-carrera.entity';
import { CarreraMateria } from '../carrera/entities/carrera-materia.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Inscripcion,
      Usuario,
      Materia,
      UsuarioCarrera,
      CarreraMateria,
    ]),
    CarreraModule,
  ],
  controllers: [InscripcionesController],
  providers: [InscripcionesService],
  exports: [InscripcionesService],
})
export class InscripcionesModule {}
