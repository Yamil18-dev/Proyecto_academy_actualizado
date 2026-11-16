import { Module } from '@nestjs/common';
import { UsuariosModule } from './usuarios/usuarios.module';
import { RolesModule } from './roles/roles.module';
import { NotasModule } from './notas/notas.module';
import { MateriasModule } from './materias/materias.module';
import { DatabaseModule } from './database/database.module';
import { InscripcionesModule } from './inscripciones/inscripciones.module';
import { LibrosModule } from './libros/libros.module';

@Module({
  imports: [
    DatabaseModule,
    UsuariosModule,
    RolesModule,
    NotasModule,
    MateriasModule,
    InscripcionesModule,
    LibrosModule,
  ],
  controllers: [],
  providers: [],
})
export class AppModule {}
