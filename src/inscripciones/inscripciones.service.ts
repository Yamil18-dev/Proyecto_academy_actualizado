import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';

import { Inscripcion } from './entities/inscripcione.entity';
import { Usuario } from '../usuarios/entities/usuario.entity';
import { Materia } from '../materias/entities/materia.entity';
import { UsuarioCarrera } from '../carrera/entities/usuario-carrera.entity';
import { CarreraMateria } from '../carrera/entities/carrera-materia.entity';
import { CreateInscripcionDto } from './dto/create-inscripcione.dto';
import { RoleEnum } from '../roles/enums/role.enum';

@Injectable()
export class InscripcionesService {
  constructor(
    @InjectRepository(Inscripcion)
    private readonly inscripcionRepo: Repository<Inscripcion>,
    @InjectRepository(Usuario)
    private readonly usuarioRepo: Repository<Usuario>,
    @InjectRepository(Materia)
    private readonly materiaRepo: Repository<Materia>,
    @InjectRepository(UsuarioCarrera)
    private readonly usuarioCarreraRepo: Repository<UsuarioCarrera>,
    @InjectRepository(CarreraMateria)
    private readonly carreraMateriaRepo: Repository<CarreraMateria>,
  ) {}

  async create(
    createInscripcionDto: CreateInscripcionDto,
  ): Promise<Inscripcion> {
    const { estudianteId, materiaId } = createInscripcionDto;

    const estudiante = await this.usuarioRepo.findOne({
      where: { id: estudianteId },
      relations: { rol: true },
    });

    if (!estudiante) {
      throw new NotFoundException(
        `El estudiante con ID #${estudianteId} no existe`,
      );
    }

    if (!estudiante.estado) {
      throw new BadRequestException(
        'Un estudiante inactivo no puede inscribirse',
      );
    }

    const rolNombre = estudiante.rol?.nombre as RoleEnum;
    if (rolNombre !== RoleEnum.ESTUDIANTE) {
      throw new BadRequestException(
        'El usuario seleccionado no tiene rol de estudiante',
      );
    }

    const materia = await this.materiaRepo.findOne({
      where: { id: materiaId },
    });
    if (!materia) {
      throw new NotFoundException(`La materia con ID #${materiaId} no existe`);
    }
    if (!materia.estado) {
      throw new BadRequestException(
        'No puedes inscribirte a una materia inactiva',
      );
    }

    // 1. Verificar que el estudiante pertenezca a una carrera activa
    const carrerasEstudiante = await this.usuarioCarreraRepo.find({
      where: {
        usuario: { id: estudianteId },
        estado: true,
        carrera: { estado: true },
      },
      relations: { carrera: true },
    });

    if (carrerasEstudiante.length === 0) {
      throw new BadRequestException(
        'El estudiante no está matriculado en ninguna carrera activa',
      );
    }

    // 2. Verificar que la materia pertenezca a la malla de su carrera
    const carreraIds = carrerasEstudiante.map((uc) => uc.carrera.id);
    const materiaEnCarrera = await this.carreraMateriaRepo.findOne({
      where: {
        carrera: { id: In(carreraIds) },
        materia: { id: materiaId },
      },
    });

    if (!materiaEnCarrera) {
      throw new BadRequestException(
        'La materia no pertenece a la carrera del estudiante',
      );
    }

    const yaInscrito = await this.inscripcionRepo.findOne({
      where: {
        estudiante: { id: estudianteId },
        materia: { id: materiaId },
      },
    });

    if (yaInscrito) {
      throw new BadRequestException(
        'El estudiante ya está inscrito en esta materia',
      );
    }

    const inscripcion = this.inscripcionRepo.create({
      estudiante,
      materia,
    });

    return await this.inscripcionRepo.save(inscripcion);
  }

  async findAll(): Promise<Inscripcion[]> {
    return await this.inscripcionRepo.find({
      relations: {
        estudiante: true,
        materia: true,
      },
      select: {
        id: true,
        creado_en: true,
        estudiante: {
          id: true,
          nombre: true,
          email: true,
          estado: true,
        },
        materia: {
          id: true,
          codigo: true,
          nombre: true,
        },
      },
    });
  }

  async findByEstudiante(estudianteId: number): Promise<Inscripcion[]> {
    return await this.inscripcionRepo.find({
      where: { estudiante: { id: estudianteId } },
      relations: { materia: true, notas: true },
    });
  }

  async findByMateria(materiaId: number): Promise<Inscripcion[]> {
    return await this.inscripcionRepo.find({
      where: { materia: { id: materiaId } },
      relations: { estudiante: true },
      select: {
        id: true,
        creado_en: true,
        estudiante: {
          id: true,
          nombre: true,
          email: true,
          estado: true,
        },
      },
    });
  }

  async remove(id: number): Promise<{ message: string }> {
    const inscripcion = await this.inscripcionRepo.findOne({ where: { id } });
    if (!inscripcion) {
      throw new NotFoundException(`Inscripción #${id} no encontrada`);
    }
    await this.inscripcionRepo.remove(inscripcion);
    return { message: `Inscripción #${id} eliminada correctamente` };
  }
}
