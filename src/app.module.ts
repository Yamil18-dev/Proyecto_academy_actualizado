import { Module } from '@nestjs/common';
import { UsuariosModule } from './usuarios/usuarios.module';
import { RolesModule } from './roles/roles.module';
import { NotasModule } from './notas/notas.module';
import { MateriasModule } from './materias/materias.module';
import { DatabaseModule } from './database/database.module';
import { InscripcionesModule } from './inscripciones/inscripciones.module';
import { LibrosModule } from './libros/libros.module';
import { CarreraModule } from './carrera/carrera.module';
import { SeedModule } from './seed/seed.module';

@Module({
  imports: [
    DatabaseModule,
    UsuariosModule,
    RolesModule,
    NotasModule,
    MateriasModule,
    InscripcionesModule,
    LibrosModule,
    CarreraModule,
    SeedModule,
  ],
  controllers: [],
  providers: [],
})
export class AppModule {}
