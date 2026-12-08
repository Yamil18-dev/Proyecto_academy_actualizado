import { Module } from '@nestjs/common';
import { CarreraService } from './carrera.service';
import { CarreraController } from './carrera.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Carrera } from './entities/carrera.entity';
import { UsuarioCarrera } from './entities/usuario-carrera.entity';
import { CarreraMateria } from './entities/carrera-materia.entity';
import { Materia } from '../materias/entities/materia.entity';
import { Usuario } from '../usuarios/entities/usuario.entity';
@Module({
  imports: [
    TypeOrmModule.forFeature([
      Carrera,
      UsuarioCarrera,
      CarreraMateria,
      Materia,
      Usuario,
    ]),
  ],
  controllers: [CarreraController],
  providers: [CarreraService],
})
export class CarreraModule {}
