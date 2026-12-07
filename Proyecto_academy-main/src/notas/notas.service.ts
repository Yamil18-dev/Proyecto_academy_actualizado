import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Nota } from './entities/nota.entity';
import { Inscripcion } from '../inscripciones/entities/inscripcione.entity';
import { CreateNotaDto } from './dto/create-nota.dto';
import { UpdateNotaDto } from './dto/update-nota.dto';

@Injectable()
export class NotasService {
  constructor(
    @InjectRepository(Nota)
    private readonly notaRepo: Repository<Nota>,
    @InjectRepository(Inscripcion)
    private readonly inscripcionRepo: Repository<Inscripcion>,
  ) {}

  async create(createNotaDto: CreateNotaDto): Promise<Nota> {
    const { inscripcionId, puntaje, observacion } = createNotaDto;

    const inscripcion = await this.inscripcionRepo.findOne({
      where: { id: inscripcionId },
      relations: {
        estudiante: true,
        materia: true,
      },
    });

    if (!inscripcion) {
      throw new NotFoundException(`La inscripción #${inscripcionId} no existe`);
    }

    const nuevaNota = this.notaRepo.create({
      puntaje,
      observacion,
      inscripcion,
    });

    return await this.notaRepo.save(nuevaNota);
  }

  async findAll(): Promise<Nota[]> {
    return await this.notaRepo.find({
      relations: {
        inscripcion: {
          estudiante: true,
          materia: true,
        },
      },
    });
  }

  async findOne(id: number): Promise<Nota> {
    const nota = await this.notaRepo.findOne({
      where: { id },
      relations: {
        inscripcion: {
          estudiante: true,
          materia: true,
        },
      },
    });

    if (!nota) {
      throw new NotFoundException(`Nota con ID #${id} no encontrada`);
    }
    return nota;
  }

  async findByInscripcion(inscripcionId: number): Promise<Nota[]> {
    return await this.notaRepo.find({
      where: { inscripcion: { id: inscripcionId } },
      relations: {
        inscripcion: { materia: true },
      },
    });
  }

  async update(id: number, updateNotaDto: UpdateNotaDto): Promise<Nota> {
    const nota = await this.findOne(id);

    if (updateNotaDto.inscripcionId) {
      const inscripcion = await this.inscripcionRepo.findOne({
        where: { id: updateNotaDto.inscripcionId },
      });
      if (!inscripcion)
        throw new NotFoundException('Inscripción no encontrada');
      nota.inscripcion = inscripcion;
    }

    this.notaRepo.merge(nota, updateNotaDto);
    return await this.notaRepo.save(nota);
  }

  async remove(id: number): Promise<{ message: string }> {
    const nota = await this.findOne(id);
    await this.notaRepo.remove(nota);
    return { message: `Nota #${id} eliminada correctamente` };
  }
}
