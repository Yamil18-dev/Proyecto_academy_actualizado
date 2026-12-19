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

    const existente = await this.notaRepo.findOne({
      where: { inscripcion: { id: inscripcionId } },
      order: { id: 'DESC' },
    });

    if (existente) {
      existente.puntaje = puntaje;
      existente.observacion = observacion;
      const actualizada = await this.notaRepo.save(existente);
      return await this.findOne(actualizada.id);
    }

    const nuevaNota = this.notaRepo.create({
      puntaje,
      observacion,
      inscripcion,
    });

    const guardada = await this.notaRepo.save(nuevaNota);
    return await this.findOne(guardada.id);
  }

  async findAll(): Promise<Nota[]> {
    return await this.notaRepo.find({
      relations: {
        inscripcion: {
          estudiante: true,
          materia: true,
        },
      },
      order: { id: 'DESC' },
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
        inscripcion: {
          estudiante: true,
          materia: true,
        },
      },
      order: { id: 'DESC' },
    });
  }

  async update(id: number, updateNotaDto: UpdateNotaDto): Promise<Nota> {
    const nota = await this.findOne(id);

    if (updateNotaDto.inscripcionId) {
      const inscripcion = await this.inscripcionRepo.findOne({
        where: { id: updateNotaDto.inscripcionId },
        relations: {
          estudiante: true,
          materia: true,
        },
      });
      if (!inscripcion) {
        throw new NotFoundException('Inscripción no encontrada');
      }
      nota.inscripcion = inscripcion;
    }

    this.notaRepo.merge(nota, updateNotaDto);
    const actualizada = await this.notaRepo.save(nota);
    return await this.findOne(actualizada.id);
  }

  async remove(id: number): Promise<{ message: string }> {
    const nota = await this.findOne(id);
    await this.notaRepo.remove(nota);
    return { message: `Nota #${id} eliminada correctamente` };
  }
}