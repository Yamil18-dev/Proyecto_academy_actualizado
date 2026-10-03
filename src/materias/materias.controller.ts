import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  ParseIntPipe,
  UseGuards,
} from '@nestjs/common';
import { MateriasService } from './materias.service';
import { CreateMateriaDto } from './dto/create-materia.dto';
import { UpdateMateriaDto } from './dto/update-materia.dto';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { RoleEnum } from '../roles/enums/role.enum';

//@UseGuards(RolesGuard)
@Controller('materias')
export class MateriasController {
  constructor(private readonly materiasService: MateriasService) {}

  @Post()
  @Roles(RoleEnum.ADMIN, RoleEnum.DIRECTOR)
  create(@Body() createMateriaDto: CreateMateriaDto) {
    return this.materiasService.create(createMateriaDto);
  }

  @Get()
  @Roles(
    RoleEnum.ADMIN,
    RoleEnum.DIRECTOR,
    RoleEnum.DOCENTE,
    RoleEnum.ESTUDIANTE,
  )
  findAll() {
    return this.materiasService.findAll();
  }

  @Get('docente/:docenteId')
  @Roles(RoleEnum.ADMIN, RoleEnum.DIRECTOR, RoleEnum.DOCENTE)
  findByDocente(@Param('docenteId', ParseIntPipe) docenteId: number) {
    return this.materiasService.findByDocente(docenteId);
  }

  @Get(':id')
  @Roles(
    RoleEnum.ADMIN,
    RoleEnum.DIRECTOR,
    RoleEnum.DOCENTE,
    RoleEnum.ESTUDIANTE,
  )
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.materiasService.findOne(id);
  }

  @Patch(':id')
  @Roles(RoleEnum.ADMIN, RoleEnum.DIRECTOR)
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateMateriaDto: UpdateMateriaDto,
  ) {
    return this.materiasService.update(id, updateMateriaDto);
  }

  @Delete(':id')
  @Roles(RoleEnum.ADMIN)
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.materiasService.remove(id);
  }
}
