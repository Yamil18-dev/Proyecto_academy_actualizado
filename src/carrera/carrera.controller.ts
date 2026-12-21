import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
} from '@nestjs/common';
import { CarreraService } from './carrera.service';
import { CreateCarreraDto } from './dto/create-carrera.dto';
import { UpdateCarreraDto } from './dto/update-carrera.dto';
import { AsignarMateriaDto } from './dto/asignar-materia.dto';
import { AsignarUsuarioDto } from './dto/asignar-usuario.dto';
import { Roles } from '../auth/decorators/roles.decorator';
import { RoleEnum } from '../roles/enums/role.enum';

@Controller('carrera')
export class CarreraController {
  constructor(private readonly carreraService: CarreraService) {}

  @Post()
  @Roles(RoleEnum.ADMIN, RoleEnum.DIRECTOR)
  create(@Body() createCarreraDto: CreateCarreraDto) {
    return this.carreraService.create(createCarreraDto);
  }

  @Get()
  @Roles(RoleEnum.ADMIN, RoleEnum.DIRECTOR, RoleEnum.DOCENTE, RoleEnum.ESTUDIANTE)
  findAll() {
    return this.carreraService.findAll();
  }

  @Get(':id')
  @Roles(RoleEnum.ADMIN, RoleEnum.DIRECTOR, RoleEnum.DOCENTE, RoleEnum.ESTUDIANTE)
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.carreraService.findOne(id);
  }

  @Patch(':id')
  @Roles(RoleEnum.ADMIN, RoleEnum.DIRECTOR)
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateCarreraDto: UpdateCarreraDto,
  ) {
    return this.carreraService.update(id, updateCarreraDto);
  }

  @Delete(':id')
  @Roles(RoleEnum.ADMIN, RoleEnum.DIRECTOR)
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.carreraService.remove(id);
  }

  // ============== RUTAS CARRERA <-> MATERIAS ==============

  @Post(':id/materias')
  @Roles(RoleEnum.ADMIN, RoleEnum.DIRECTOR)
  asignarMateria(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: AsignarMateriaDto,
  ) {
    return this.carreraService.asignarMateria(id, dto);
  }

  @Get(':id/materias')
  @Roles(RoleEnum.ADMIN, RoleEnum.DIRECTOR, RoleEnum.DOCENTE, RoleEnum.ESTUDIANTE)
  obtenerMaterias(@Param('id', ParseIntPipe) id: number) {
    return this.carreraService.obtenerMaterias(id);
  }

  @Delete(':id/materias/:materiaId')
  @Roles(RoleEnum.ADMIN, RoleEnum.DIRECTOR)
  quitarMateria(
    @Param('id', ParseIntPipe) id: number,
    @Param('materiaId', ParseIntPipe) materiaId: number,
  ) {
    return this.carreraService.quitarMateria(id, materiaId);
  }

  // ============== RUTAS CARRERA <-> USUARIOS ==============

  @Post(':id/usuarios')
  @Roles(RoleEnum.ADMIN, RoleEnum.DIRECTOR)
  asignarUsuario(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: AsignarUsuarioDto,
  ) {
    return this.carreraService.asignarUsuario(id, dto);
  }

  @Get(':id/usuarios')
  @Roles(RoleEnum.ADMIN, RoleEnum.DIRECTOR, RoleEnum.DOCENTE, RoleEnum.ESTUDIANTE)
  obtenerUsuarios(@Param('id', ParseIntPipe) id: number) {
    return this.carreraService.obtenerUsuarios(id);
  }

  @Delete(':id/usuarios/:usuarioId')
  @Roles(RoleEnum.ADMIN, RoleEnum.DIRECTOR)
  quitarUsuario(
    @Param('id', ParseIntPipe) id: number,
    @Param('usuarioId', ParseIntPipe) usuarioId: number,
  ) {
    return this.carreraService.quitarUsuario(id, usuarioId);
  }
}