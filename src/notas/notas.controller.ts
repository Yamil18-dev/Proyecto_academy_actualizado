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
import { NotasService } from './notas.service';
import { CreateNotaDto } from './dto/create-nota.dto';
import { UpdateNotaDto } from './dto/update-nota.dto';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { RoleEnum } from '../roles/enums/role.enum';

@UseGuards(RolesGuard)
@Controller('notas')
export class NotasController {
  constructor(private readonly notasService: NotasService) {}

  @Post()
  @Roles(RoleEnum.DOCENTE, RoleEnum.ADMIN, RoleEnum.DIRECTOR)
  create(@Body() createNotaDto: CreateNotaDto) {
    return this.notasService.create(createNotaDto);
  }

  @Get()
  @Roles(RoleEnum.DOCENTE, RoleEnum.ADMIN, RoleEnum.DIRECTOR)
  findAll() {
    return this.notasService.findAll();
  }

  @Get('inscripcion/:inscripcionId')
  @Roles(
    RoleEnum.DOCENTE,
    RoleEnum.ADMIN,
    RoleEnum.DIRECTOR,
    RoleEnum.ESTUDIANTE,
  )
  findByInscripcion(
    @Param('inscripcionId', ParseIntPipe) inscripcionId: number,
  ) {
    return this.notasService.findByInscripcion(inscripcionId);
  }

  @Get(':id')
  @Roles(
    RoleEnum.DOCENTE,
    RoleEnum.ADMIN,
    RoleEnum.DIRECTOR,
    RoleEnum.ESTUDIANTE,
  )
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.notasService.findOne(id);
  }

  @Patch(':id')
  @Roles(RoleEnum.DOCENTE, RoleEnum.ADMIN, RoleEnum.DIRECTOR)
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateNotaDto: UpdateNotaDto,
  ) {
    return this.notasService.update(id, updateNotaDto);
  }

  @Delete(':id')
  @Roles(RoleEnum.ADMIN, RoleEnum.DIRECTOR)
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.notasService.remove(id);
  }
}