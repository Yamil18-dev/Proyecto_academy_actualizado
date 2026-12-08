import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  ParseIntPipe,
} from '@nestjs/common';
import { UsuariosService } from './usuarios.service.js';
import { CreateUsuarioDto } from './dto/create-usuario.dto.js';
import { UpdateUsuarioDto } from './dto/update-usuario.dto.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { RoleEnum } from '../roles/enums/role.enum.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';

//@UseGuards(RolesGuard)
@Controller('usuarios')
export class UsuariosController {
  constructor(private readonly usuariosService: UsuariosService) {}

  @Post()
  @Roles(RoleEnum.ADMIN, RoleEnum.DIRECTOR)
  create(@Body() createUsuarioDto: CreateUsuarioDto) {
    return this.usuariosService.create(createUsuarioDto);
  }

  @Get()
  @Roles(RoleEnum.ADMIN, RoleEnum.DIRECTOR)
  findAll() {
    return this.usuariosService.findAll();
  }

  @Get(':id')
  @Roles(
    RoleEnum.ADMIN,
    RoleEnum.DIRECTOR,
    RoleEnum.ESTUDIANTE,
    RoleEnum.DOCENTE,
  )
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.usuariosService.findOne(id);
  }

  @Patch(':id')
  @Roles(RoleEnum.ADMIN)
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateUsuarioDto: UpdateUsuarioDto,
  ) {
    return this.usuariosService.update(id, updateUsuarioDto);
  }

  @Delete(':id')
  @Roles(RoleEnum.ADMIN)
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.usuariosService.remove(id);
  }

  @Post('login')
  login(@Body() loginDto: { email: string; password: string }) {
    return this.usuariosService.login(loginDto);
  }
}
