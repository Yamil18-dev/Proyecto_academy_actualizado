import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Carrera } from './entities/carrera.entity';
import { CarreraMateria } from './entities/carrera-materia.entity';
import { UsuarioCarrera } from './entities/usuario-carrera.entity';
import { Materia } from '../materias/entities/materia.entity';
import { Usuario } from '../usuarios/entities/usuario.entity';
import { CreateCarreraDto } from './dto/create-carrera.dto';
import { UpdateCarreraDto } from './dto/update-carrera.dto';
import { AsignarMateriaDto } from './dto/asignar-materia.dto';
import { AsignarUsuarioDto } from './dto/asignar-usuario.dto';

@Injectable()
export class CarreraService {
  constructor(
    @InjectRepository(Carrera)
    private readonly carreraRepository: Repository<Carrera>,
    @InjectRepository(CarreraMateria)
    private readonly carreraMateriaRepository: Repository<CarreraMateria>,
    @InjectRepository(UsuarioCarrera)
    private readonly usuarioCarreraRepository: Repository<UsuarioCarrera>,
    @InjectRepository(Materia)
    private readonly materiaRepository: Repository<Materia>,
    @InjectRepository(Usuario)
    private readonly usuarioRepository: Repository<Usuario>,
  ) {}

  // ================= CRUD CARRERA =================

  async create(createCarreraDto: CreateCarreraDto) {
    const existe = await this.carreraRepository.findOne({
      where: { nombre: createCarreraDto.nombre.trim() },
    });

    if (existe) {
      throw new ConflictException(
        `La carrera "${createCarreraDto.nombre}" ya existe`,
      );
    }

    const carrera = this.carreraRepository.create({
      ...createCarreraDto,
      nombre: createCarreraDto.nombre.trim(),
    });

    return await this.carreraRepository.save(carrera);
  }

  async findAll() {
    return await this.carreraRepository.find({
      where: { estado: true },
      order: { id: 'ASC' },
    });
  }

  async findOne(id: number) {
    const carrera = await this.carreraRepository.findOne({ where: { id } });
    if (!carrera) {
      throw new NotFoundException(`Carrera con id ${id} no encontrada`);
    }
    return carrera;
  }

  async update(id: number, updateCarreraDto: UpdateCarreraDto) {
    const carrera = await this.findOne(id);

    if (updateCarreraDto.nombre) {
      const nombreLimpio = updateCarreraDto.nombre.trim();
      const duplicada = await this.carreraRepository.findOne({
        where: { nombre: nombreLimpio },
      });
      if (duplicada && duplicada.id !== id) {
        throw new ConflictException(
          `Ya existe otra carrera con el nombre "${nombreLimpio}"`,
        );
      }
      updateCarreraDto.nombre = nombreLimpio;
    }

    Object.assign(carrera, updateCarreraDto);
    return await this.carreraRepository.save(carrera);
  }

  async remove(id: number) {
    const carrera = await this.findOne(id);
    carrera.estado = false;
    return await this.carreraRepository.save(carrera);
  }

  // ================= CARRERA <-> MATERIAS =================

  async asignarMateria(carreraId: number, dto: AsignarMateriaDto) {
    const carrera = await this.findOne(carreraId);

    const materia = await this.materiaRepository.findOne({
      where: { id: dto.materiaId },
    });
    if (!materia) {
      throw new NotFoundException(
        `Materia con id ${dto.materiaId} no encontrada`,
      );
    }

    const yaAsignada = await this.carreraMateriaRepository.findOne({
      where: {
        carrera: { id: carreraId },
        materia: { id: dto.materiaId },
      },
    });
    if (yaAsignada) {
      throw new ConflictException('Esta materia ya está asignada a la carrera');
    }

    const relacion = this.carreraMateriaRepository.create({
      carrera,
      materia,
      semestre: dto.semestre,
    });

    return await this.carreraMateriaRepository.save(relacion);
  }

  async obtenerMaterias(carreraId: number) {
    await this.findOne(carreraId);

    return await this.carreraMateriaRepository.find({
      where: { carrera: { id: carreraId } },
      relations: { materia: true },
      order: { semestre: 'ASC' },
    });
  }

  async quitarMateria(carreraId: number, materiaId: number) {
    const relacion = await this.carreraMateriaRepository.findOne({
      where: {
        carrera: { id: carreraId },
        materia: { id: materiaId },
      },
    });

    if (!relacion) {
      throw new NotFoundException('La materia no está asignada a esta carrera');
    }

    await this.carreraMateriaRepository.remove(relacion);
    return { message: 'Materia quitada de la carrera correctamente' };
  }

  // ================= CARRERA <-> USUARIOS =================

  async asignarUsuario(carreraId: number, dto: AsignarUsuarioDto) {
    const carrera = await this.findOne(carreraId);

    const usuario = await this.usuarioRepository.findOne({
      where: { id: dto.usuarioId },
      relations: { rol: true },
    });
    if (!usuario) {
      throw new NotFoundException(
        `Usuario con id ${dto.usuarioId} no encontrado`,
      );
    }

    // Opcional: si quieres restringir solo a estudiantes, descomenta y ajusta el nombre de tu rol:
    // if (usuario.rol?.nombre.toUpperCase() !== 'ESTUDIANTE') {
    //   throw new BadRequestException('Solo se pueden asignar usuarios con rol ESTUDIANTE');
    // }

    const existente = await this.usuarioCarreraRepository.findOne({
      where: {
        carrera: { id: carreraId },
        usuario: { id: dto.usuarioId },
      },
    });

    if (existente) {
      if (existente.estado) {
        throw new ConflictException('El usuario ya pertenece a esta carrera');
      }
      existente.estado = true;
      return await this.usuarioCarreraRepository.save(existente);
    }

    const relacion = this.usuarioCarreraRepository.create({
      carrera,
      usuario,
    });

    return await this.usuarioCarreraRepository.save(relacion);
  }

  async obtenerUsuarios(carreraId: number) {
    await this.findOne(carreraId);

    const registros = await this.usuarioCarreraRepository.find({
      where: { carrera: { id: carreraId }, estado: true },
      relations: {
        usuario: {
          rol: true,
        },
      },
      order: { id: 'ASC' },
    });

    // Quitamos el password antes de responder
    return registros.map((reg) => {
      const { password, ...usuarioSeguro } = reg.usuario;
      return {
        ...reg,
        usuario: usuarioSeguro,
      };
    });
  }

  async quitarUsuario(carreraId: number, usuarioId: number) {
    const relacion = await this.usuarioCarreraRepository.findOne({
      where: {
        carrera: { id: carreraId },
        usuario: { id: usuarioId },
        estado: true,
      },
    });

    if (!relacion) {
      throw new NotFoundException(
        'El usuario no está inscrito en esta carrera',
      );
    }

    relacion.estado = false;
    await this.usuarioCarreraRepository.save(relacion);
    return { message: 'Usuario retirado de la carrera correctamente' };
  }
}
