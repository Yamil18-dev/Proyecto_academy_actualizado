import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Inscripcion } from './entities/inscripcione.entity';
import { Usuario } from '../usuarios/entities/usuario.entity';
import { Materia } from '../materias/entities/materia.entity';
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
