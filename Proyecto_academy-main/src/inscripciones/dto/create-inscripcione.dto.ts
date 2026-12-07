import { IsInt, IsNotEmpty, IsPositive } from 'class-validator';

export class CreateInscripcionDto {
  @IsInt()
  @IsPositive()
  @IsNotEmpty({ message: 'El ID del estudiante es obligatorio' })
  estudianteId: number;

  @IsInt()
  @IsPositive()
  @IsNotEmpty({ message: 'El ID de la materia es obligatorio' })
  materiaId: number;
}
