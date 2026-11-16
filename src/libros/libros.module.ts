import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LibrosController } from './libros.controller';
import { Libro } from './entities/libro.entity';
import { LibrosService } from './libros.service';
import { Usuario } from '../usuarios/entities/usuario.entity';
@Module({
  imports: [TypeOrmModule.forFeature([Libro, Usuario])],
  controllers: [LibrosController],
  providers: [LibrosService],
  exports: [LibrosService],
})
export class LibrosModule {}
