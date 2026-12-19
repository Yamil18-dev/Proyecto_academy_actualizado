import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, ILike } from 'typeorm';
import * as fs from 'fs/promises';
import * as path from 'path';
import { Libro } from './entities/libro.entity';
import { CreateLibroDto } from './dto/create-libro.dto';
import { UpdateLibroDto } from './dto/update-libro.dto';
import { Usuario } from '../usuarios/entities/usuario.entity';
import { ForbiddenException } from '@nestjs/common';
import { RoleEnum } from '../roles/enums/role.enum';

@Injectable()
export class LibrosService {
  private readonly uploadDir = path.join(process.cwd(), 'uploads', 'libros');
  constructor(
    @InjectRepository(Libro)
    private readonly libroRepo: Repository<Libro>,
    @InjectRepository(Usuario)
    private readonly usuarioRepo: Repository<Usuario>,
  ) {}

  private async guardarPdfEnDisco(
    pdfFile: Express.Multer.File,
  ): Promise<string> {
    await fs.mkdir(this.uploadDir, { recursive: true });
    const nombreLimpio = pdfFile.originalname.replace(/[^a-zA-Z0-9.-]/g, '_');
    const nombreFinal = `${Date.now()}-${nombreLimpio}`;
    const rutaCompleta = path.join(this.uploadDir, nombreFinal);

    await fs.writeFile(rutaCompleta, pdfFile.buffer);
    return path.join('uploads', 'libros', nombreFinal);
  }

  private async borrarPdfDeDisco(rutaRelativa: string): Promise<void> {
    if (!rutaRelativa) return;
    const rutaCompleta = path.join(process.cwd(), rutaRelativa);
    try {
      await fs.unlink(rutaCompleta);
    } catch {}
  }
  async create(dto: CreateLibroDto) {
    const usuario = await this.usuarioRepo.findOne({
      where: { id: dto.usuarioId },
      relations: { rol: true },
    });

    if (!usuario) {
      throw new NotFoundException(
        `Usuario con id ${dto.usuarioId} no encontrado`,
      );
    }

    if (usuario.rol?.nombre !== RoleEnum.ADMIN) {
      throw new ForbiddenException('Solo un usuario Admin puede crear libros');
    }

    const portadaBytes = dto.portada
      ? Buffer.from(
          dto.portada.replace(/^data:image\/\w+;base64,/, ''),
          'base64',
        )
      : undefined;

    const nuevoLibro = this.libroRepo.create({
      nombre: dto.nombre,
      categoria: dto.categoria,
      portada: portadaBytes,
      contenido: dto.contenido,
      creadoPor: usuario,
    });

    const guardado = await this.libroRepo.save(nuevoLibro);
    const { portada, ...resultado } = guardado;
    return resultado;
  }

  async findAll(categoria?: string) {
    const where = categoria ? { categoria: ILike(`%${categoria}%`) } : {};

    return this.libroRepo.find({
      where,
      select: {
        id: true,
        nombre: true,
        categoria: true,
        contenido: true,
        creadoEn: true,
        creadoPor: {
          id: true,
          nombre: true,
          email: true,
        },
      },
      relations: { creadoPor: true },
      order: { creadoEn: 'DESC' },
    });
  }

  async findOne(id: number) {
    const libro = await this.libroRepo.findOne({
      where: { id },
      select: {
        id: true,
        nombre: true,
        categoria: true,
        contenido: true,
        creadoEn: true,
        creadoPor: {
          id: true,
          nombre: true,
          email: true,
        },
      },
      relations: { creadoPor: true },
    });

    if (!libro) {
      throw new NotFoundException(`Libro con id ${id} no encontrado`);
    }
    return libro;
  }

  async getPortada(id: number): Promise<Buffer> {
    const libro = await this.libroRepo.findOne({
      where: { id },
      select: {
        id: true,
        portada: true,
      },
    });

    if (!libro || !libro.portada) {
      throw new NotFoundException('Portada no encontrada');
    }
    return libro.portada;
  }

  async getPdfPath(id: number): Promise<string> {
    const libro = await this.libroRepo.findOne({
      where: { id },
      select: {
        id: true,
        contenido: true,
      },
    });

    if (!libro || !libro.contenido) {
      throw new NotFoundException('PDF no encontrado');
    }
    return path.join(process.cwd(), libro.contenido);
  }
  async update(
    id: number,
    dto: UpdateLibroDto,
    portadaFile?: Express.Multer.File,
    pdfFile?: Express.Multer.File,
  ) {
    const libro = await this.libroRepo.findOne({ where: { id } });
    if (!libro) {
      throw new NotFoundException(`Libro con id ${id} no encontrado`);
    }

    if (dto.nombre !== undefined) libro.nombre = dto.nombre;
    if (dto.categoria !== undefined) libro.categoria = dto.categoria;

    if (portadaFile) {
      libro.portada = portadaFile.buffer;
    }

    if (pdfFile) {
      await this.borrarPdfDeDisco(libro.contenido);
      libro.contenido = await this.guardarPdfEnDisco(pdfFile);
    }

    const actualizado = await this.libroRepo.save(libro);
    const { portada, ...resultado } = actualizado;
    return resultado;
  }

  async remove(id: number) {
    const libro = await this.libroRepo.findOne({ where: { id } });
    if (!libro) {
      throw new NotFoundException(`Libro con id ${id} no encontrado`);
    }

    await this.borrarPdfDeDisco(libro.contenido);
    await this.libroRepo.remove(libro);

    return { message: `Libro "${libro.nombre}" eliminado correctamente` };
  }
}
