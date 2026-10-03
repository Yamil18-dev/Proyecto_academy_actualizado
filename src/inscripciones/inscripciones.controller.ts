import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Delete,
  ParseIntPipe,
  UseGuards,
} from '@nestjs/common';
import { InscripcionesService } from './inscripciones.service';
import { CreateInscripcionDto } from './dto/create-inscripcione.dto';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { RoleEnum } from '../roles/enums/role.enum';

//@UseGuards(RolesGuard)
@Controller('inscripciones')
export class InscripcionesController {
  constructor(private readonly inscripcionesService: InscripcionesService) {}

  @Post()
  @Roles(RoleEnum.ADMIN, RoleEnum.DIRECTOR)
  create(@Body() createInscripcionDto: CreateInscripcionDto) {
    return this.inscripcionesService.create(createInscripcionDto);
  }

  @Get()
  @Roles(RoleEnum.ADMIN, RoleEnum.DIRECTOR)
  findAll() {
    return this.inscripcionesService.findAll();
  }

  @Get('materia/:materiaId')
  @Roles(RoleEnum.ADMIN, RoleEnum.DIRECTOR, RoleEnum.DOCENTE)
  findByMateria(@Param('materiaId', ParseIntPipe) materiaId: number) {
    return this.inscripcionesService.findByMateria(materiaId);
  }

  @Get('estudiante/:estudianteId')
  @Roles(
    RoleEnum.ADMIN,
    RoleEnum.DIRECTOR,
    RoleEnum.DOCENTE,
    RoleEnum.ESTUDIANTE,
  )
  findByEstudiante(@Param('estudianteId', ParseIntPipe) estudianteId: number) {
    return this.inscripcionesService.findByEstudiante(estudianteId);
  }

  @Delete(':id')
  @Roles(RoleEnum.ADMIN, RoleEnum.DIRECTOR)
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.inscripcionesService.remove(id);
  }
}
