import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';

import { Usuario } from './entities/usuario.entity.js';
import { Role } from '../roles/entities/role.entity.js';
import { CreateUsuarioDto } from './dto/create-usuario.dto.js';
import { UpdateUsuarioDto } from './dto/update-usuario.dto.js';

@Injectable()
export class UsuariosService {
  constructor(
    @InjectRepository(Usuario)
    private readonly usuarioRepo: Repository<Usuario>,
    @InjectRepository(Role)
    private readonly roleRepo: Repository<Role>,
  ) {}

  async create(createUsuarioDto: CreateUsuarioDto): Promise<Usuario> {
    const existeEmail = await this.usuarioRepo.findOne({
      where: { email: createUsuarioDto.email },
    });
    if (existeEmail) {
      throw new BadRequestException('El correo ya está registrado');
    }

    const rol = await this.roleRepo.findOne({
      where: { id: createUsuarioDto.rolId },
    });
    if (!rol) {
      throw new NotFoundException(
        `El rol con ID ${createUsuarioDto.rolId} no existe`,
      );
    }

    const hashedPassword = await bcrypt.hash(createUsuarioDto.password, 10);

    const nuevoUsuario = this.usuarioRepo.create({
      ...createUsuarioDto,
      password: hashedPassword,
      estado: true,
      creado_en: new Date(),
      rol: rol,
    });

    return await this.usuarioRepo.save(nuevoUsuario);
  }

  async findAll(): Promise<Usuario[]> {
    return await this.usuarioRepo.find({
      relations: {
        rol: true,
      },
      select: {
        id: true,
        nombre: true,
        email: true,
        estado: true,
        creado_en: true,
      },
    });
  }

  async findOne(id: number): Promise<Usuario> {
    const usuario = await this.usuarioRepo.findOne({
      where: { id },
      relations: {
        rol: true,
      },
    });

    if (!usuario) {
      throw new NotFoundException(`Usuario con ID ${id} no encontrado`);
    }
    return usuario;
  }

  async update(
    id: number,
    updateUsuarioDto: UpdateUsuarioDto,
  ): Promise<Usuario> {
    const usuario = await this.findOne(id);

    if (updateUsuarioDto.password) {
      updateUsuarioDto.password = await bcrypt.hash(
        updateUsuarioDto.password,
        10,
      );
    }

    if (updateUsuarioDto.rolId) {
      const rol = await this.roleRepo.findOne({
        where: { id: updateUsuarioDto.rolId },
      });
      if (!rol) throw new NotFoundException('Rol no encontrado');
      usuario.rol = rol;
    }

    this.usuarioRepo.merge(usuario, updateUsuarioDto);
    return await this.usuarioRepo.save(usuario);
  }

  async remove(id: number): Promise<{ message: string }> {
    const usuario = await this.findOne(id);
    await this.usuarioRepo.remove(usuario);
    return { message: `Usuario #${id} eliminado correctamente` };
  }

  // 1. Método para buscar al usuario por correo
  // Método para buscar el usuario por correo
  async findByEmail(email: string) {
    return await this.usuarioRepo.findOne({ where: { email } });
  }

  // Método de inicio de sesión
  async login(loginDto: { email: string; password: string }) {
    const user = await this.findByEmail(loginDto.email);

    if (!user) {
      throw new UnauthorizedException('Credenciales inválidas');
    }

    // Aquí puedes agregar la validación de tu contraseña (ej: con bcrypt)

    return {
      message: 'Inicio de sesión exitoso',
      user: {
        id: user.id,
        email: user.email,
      },
    };
  }
}
