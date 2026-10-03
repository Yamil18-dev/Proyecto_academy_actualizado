import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Materia } from './entities/materia.entity';
import { Usuario } from '../usuarios/entities/usuario.entity';
import { CreateMateriaDto } from './dto/create-materia.dto';
import { UpdateMateriaDto } from './dto/update-materia.dto';
import { RoleEnum } from '../roles/enums/role.enum';

@Injectable()
export class MateriasService {
  constructor(
    @InjectRepository(Materia)
    private readonly materiaRepo: Repository<Materia>,
    @InjectRepository(Usuario)
    private readonly usuarioRepo: Repository<Usuario>,
  ) {}

  async create(createMateriaDto: CreateMateriaDto): Promise<Materia> {
    const { codigo, docenteId, creadoPor, ...resto } = createMateriaDto;

    const existeCodigo = await this.materiaRepo.findOne({ where: { codigo } });
    if (existeCodigo) {
      throw new BadRequestException(
        `El código de materia "${codigo}" ya está registrado`,
      );
    }

    const docente = await this.usuarioRepo.findOne({
      where: { id: docenteId },
      relations: { rol: true },
    });
    if (!docente) {
      throw new NotFoundException(`El docente con ID #${docenteId} no existe`);
    }
    if (docente.rol?.nombre !== RoleEnum.DOCENTE) {
      throw new BadRequestException(
        'El usuario asignado no tiene rol de docente',
      );
    }

    const creador = await this.usuarioRepo.findOne({
      where: { id: creadoPor },
      relations: { rol: true },
    });
    if (!creador) {
      throw new NotFoundException(
        `El usuario creador con ID #${creadoPor} no existe`,
      );
    }
    const rolCreador = creador.rol?.nombre as RoleEnum;
    if (rolCreador !== RoleEnum.ADMIN && rolCreador !== RoleEnum.DIRECTOR) {
      throw new BadRequestException(
        'Solo un Admin o Director puede registrar materias',
      );
    }

    // 4. Guardar la materia
    const nuevaMateria = this.materiaRepo.create({
      ...resto,
      codigo,
      docente,
      creador,
      estado: true,
    });

    return await this.materiaRepo.save(nuevaMateria);
  }

  async findAll(): Promise<Materia[]> {
    return await this.materiaRepo.find({
      relations: {
        docente: true,
        creador: true,
      },
      select: {
        id: true,
        codigo: true,
        nombre: true,
        descripcion: true,
        estado: true,
        creado_en: true,
        docente: { id: true, nombre: true, email: true },
        creador: { id: true, nombre: true },
      },
    });
  }

  async findOne(id: number): Promise<Materia> {
    const materia = await this.materiaRepo.findOne({
      where: { id },
      relations: {
        docente: true,
        creador: true,
      },
    });

    if (!materia) {
      throw new NotFoundException(`Materia con ID #${id} no encontrada`);
    }
    return materia;
  }

  async findByDocente(docenteId: number): Promise<Materia[]> {
    return await this.materiaRepo.find({
      where: { docente: { id: docenteId } },
      relations: { docente: true },
    });
  }

  async update(
    id: number,
    updateMateriaDto: UpdateMateriaDto,
  ): Promise<Materia> {
    const materia = await this.findOne(id);

    if (updateMateriaDto.docenteId) {
      const docente = await this.usuarioRepo.findOne({
        where: { id: updateMateriaDto.docenteId },
        relations: { rol: true },
      });
      if (!docente || docente.rol?.nombre !== RoleEnum.DOCENTE) {
        throw new BadRequestException(
          'El usuario asignado debe tener rol de docente',
        );
      }
      materia.docente = docente;
    }

    this.materiaRepo.merge(materia, updateMateriaDto);
    return await this.materiaRepo.save(materia);
  }

  async remove(id: number): Promise<{ message: string }> {
    const materia = await this.findOne(id);
    await this.materiaRepo.remove(materia);
    return { message: `Materia #${id} eliminada correctamente` };
  }
}
