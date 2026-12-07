import {
  Injectable,
  OnModuleInit,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Role } from './entities/role.entity';
import { CreateRoleDto } from './dto/create-role.dto';
import { UpdateRoleDto } from './dto/update-role.dto';
import { RoleEnum } from './enums/role.enum';

@Injectable()
export class RolesService implements OnModuleInit {
  constructor(
    @InjectRepository(Role)
    private readonly roleRepo: Repository<Role>,
  ) {}

  async onModuleInit() {
    const count = await this.roleRepo.count();
    if (count === 0) {
      const rolesPorDefecto = Object.values(RoleEnum).map((nombre) =>
        this.roleRepo.create({ nombre }),
      );
      await this.roleRepo.save(rolesPorDefecto);
      console.log('Roles por defecto creados (admin, director, estudiante)');
    }
  }

  async create(createRoleDto: CreateRoleDto) {
    const existe = await this.roleRepo.findOne({
      where: { nombre: createRoleDto.nombre },
    });
    if (existe) throw new BadRequestException('El rol ya existe');

    const nuevoRol = this.roleRepo.create(createRoleDto);
    return await this.roleRepo.save(nuevoRol);
  }

  async findAll() {
    return await this.roleRepo.find();
  }

  async findOne(id: number) {
    const rol = await this.roleRepo.findOne({ where: { id } });
    if (!rol) throw new NotFoundException(`Rol #${id} no encontrado`);
    return rol;
  }

  async update(id: number, updateRoleDto: UpdateRoleDto) {
    const rol = await this.findOne(id);
    this.roleRepo.merge(rol, updateRoleDto);
    return await this.roleRepo.save(rol);
  }

  async remove(id: number) {
    const rol = await this.findOne(id);
    await this.roleRepo.remove(rol);
    return { message: `Rol #${id} eliminado` };
  }
}
