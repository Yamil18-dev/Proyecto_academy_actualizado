import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt'; // O 'bcryptjs' si usas bcryptjs
import { Usuario } from '../usuarios/entities/usuario.entity';
import { Role } from '../roles/entities/role.entity';
import { Carrera } from '../carrera/entities/carrera.entity';
import { Materia } from '../materias/entities/materia.entity';
import { CarreraMateria } from '../carrera/entities/carrera-materia.entity';
@Injectable()
export class SeedService implements OnModuleInit {
  private readonly logger = new Logger(SeedService.name);

  constructor(
    @InjectRepository(Usuario)
    private readonly usuarioRepo: Repository<Usuario>,
    @InjectRepository(Role)
    private readonly roleRepo: Repository<Role>,
    @InjectRepository(Carrera)
    private readonly carreraRepo: Repository<Carrera>,
    @InjectRepository(Materia)
    private readonly materiaRepo: Repository<Materia>,
    @InjectRepository(CarreraMateria)
    private readonly carreraMateriaRepo: Repository<CarreraMateria>,
  ) {}
  async onModuleInit() {
    await this.seedRoles();
    await this.seedUsuarios();
    await this.seedCarreras();
    await this.seedMaterias();
    await this.seedCarreraMaterias();
  }

  private async seedCarreraMaterias() {
    const mallaSeed = [
      // Ingeniería de Sistemas
      { carrera: 'Ingeniería de Sistemas', codigo: 'SIS-101', semestre: 1 },
      { carrera: 'Ingeniería de Sistemas', codigo: 'MAT-101', semestre: 1 },
      { carrera: 'Ingeniería de Sistemas', codigo: 'SIS-102', semestre: 2 },
      // Administración de Empresas
      { carrera: 'Administración de Empresas', codigo: 'ADM-101', semestre: 1 },
      { carrera: 'Administración de Empresas', codigo: 'MAT-101', semestre: 1 },
      { carrera: 'Administración de Empresas', codigo: 'CON-101', semestre: 2 },
      // Contaduría Pública
      { carrera: 'Contaduría Pública', codigo: 'CON-101', semestre: 1 },
      { carrera: 'Contaduría Pública', codigo: 'ADM-101', semestre: 2 },
      // Derecho
      { carrera: 'Derecho', codigo: 'DER-101', semestre: 1 },
    ];

    for (const item of mallaSeed) {
      const carrera = await this.carreraRepo.findOne({
        where: { nombre: item.carrera },
      });
      const materia = await this.materiaRepo.findOne({
        where: { codigo: item.codigo },
      });

      if (!carrera || !materia) continue;

      const existe = await this.carreraMateriaRepo.findOne({
        where: {
          carrera: { id: carrera.id },
          materia: { id: materia.id },
        },
      });

      if (existe) continue;

      await this.carreraMateriaRepo.save(
        this.carreraMateriaRepo.create({
          carrera,
          materia,
          semestre: item.semestre,
        }),
      );

      this.logger.log(`Malla asignada: ${item.codigo} -> ${item.carrera}`);
    }
  }
  private async seedMaterias() {
    const admin = await this.usuarioRepo.findOne({
      where: { rol: { nombre: 'admin' } },
    });
    const docente = await this.usuarioRepo.findOne({
      where: { rol: { nombre: 'docente' } },
    });

    if (!admin || !docente) {
      this.logger.warn('No se encontró admin o docente para crear materias');
      return;
    }

    const materiasSeed = [
      {
        codigo: 'SIS-101',
        nombre: 'Programación I',
        descripcion: 'Fundamentos de lógica y programación estructurada',
      },
      {
        codigo: 'SIS-102',
        nombre: 'Base de Datos I',
        descripcion: 'Modelado relacional, SQL y PostgreSQL',
      },
      {
        codigo: 'MAT-101',
        nombre: 'Cálculo I',
        descripcion: 'Límites, derivadas e integrales (materia compartida)',
      },
      {
        codigo: 'ADM-101',
        nombre: 'Administración General',
        descripcion: 'Principios de planificación, organización y control',
      },
      {
        codigo: 'CON-101',
        nombre: 'Contabilidad Básica',
        descripcion: 'Registros contables, balances y estados financieros',
      },
      {
        codigo: 'DER-101',
        nombre: 'Introducción al Derecho',
        descripcion: 'Principios fundamentales del ordenamiento jurídico',
      },
    ];

    for (const item of materiasSeed) {
      const existe = await this.materiaRepo.findOne({
        where: { codigo: item.codigo },
      });

      if (existe) continue;

      const nuevaMateria = this.materiaRepo.create({
        codigo: item.codigo,
        nombre: item.nombre,
        descripcion: item.descripcion,
        estado: true,
        docente,
        creador: admin,
      });

      await this.materiaRepo.save(nuevaMateria);
      this.logger.log(`Materia inyectada: ${item.codigo} - ${item.nombre}`);
    }
  }

  private async seedCarreras() {
    const carrerasSeed = [
      {
        nombre: 'Ingeniería de Sistemas',
        descripcion: 'Desarrollo de software, arquitectura de sistemas y redes',
      },
      {
        nombre: 'Administración de Empresas',
        descripcion: 'Gestión empresarial, finanzas y dirección estratégica',
      },
      {
        nombre: 'Contaduría Pública',
        descripcion: 'Auditoría, tributación y contabilidad financiera',
      },
      {
        nombre: 'Derecho',
        descripcion: 'Ciencias jurídicas, derecho civil, penal y corporativo',
      },
    ];

    for (const item of carrerasSeed) {
      const existe = await this.carreraRepo.findOne({
        where: { nombre: item.nombre },
      });

      if (existe) continue;

      const nuevaCarrera = this.carreraRepo.create({
        nombre: item.nombre,
        descripcion: item.descripcion,
        estado: true,
      });

      await this.carreraRepo.save(nuevaCarrera);
      this.logger.log(`Carrera inyectada: ${item.nombre}`);
    }
  }

  private async seedRoles() {
    const roles = ['admin', 'director', 'estudiante', 'docente'];

    for (const nombre of roles) {
      const existe = await this.roleRepo.findOne({ where: { nombre } });
      if (!existe) {
        await this.roleRepo.save(this.roleRepo.create({ nombre }));
        this.logger.log(`Rol creado: ${nombre}`);
      }
    }
  }

  private async seedUsuarios() {
    const usuariosSeed = [
      {
        nombre: 'Celia',
        email: 'Celia@admin.com',
        password: 'Password123!',
        rolNombre: 'admin',
      },
      {
        nombre: 'Roberto Director',
        email: 'director@academy.com',
        password: 'Password123!',
        rolNombre: 'director',
      },
      {
        nombre: 'Yamil Sandoval',
        email: 'Yamil@doncente.com',
        password: 'Password123!',
        rolNombre: 'docente',
      },
      {
        nombre: 'Ana López',
        email: 'ana.lopez@academy.com',
        password: 'Password123!',
        rolNombre: 'estudiante',
      },
      {
        nombre: 'Mario Perez',
        email: 'mario@academy.com',
        password: 'Password123!',
        rolNombre: 'estudiante',
      },
    ];

    for (const item of usuariosSeed) {
      const existe = await this.usuarioRepo.findOne({
        where: { email: item.email },
      });

      if (existe) continue;

      const rol = await this.roleRepo.findOne({
        where: { nombre: item.rolNombre },
      });

      if (!rol) continue;

      const passwordHash = await bcrypt.hash(item.password, 10);

      const nuevo = this.usuarioRepo.create({
        nombre: item.nombre,
        email: item.email,
        password: passwordHash,
        estado: true,
        creado_en: new Date(),
        rol,
      });

      await this.usuarioRepo.save(nuevo);
      this.logger.log(`Usuario inyectado: ${item.email}`);
    }
  }
}
