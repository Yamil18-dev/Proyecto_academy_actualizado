import {
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsPositive,
  IsString,
  MaxLength,
} from 'class-validator';

export class CreateMateriaDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(20, { message: 'El código no puede superar 20 caracteres' })
  codigo: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100, { message: 'El nombre no puede superar 100 caracteres' })
  nombre: string;

  @IsString()
  @IsOptional()
  descripcion?: string;

  @IsInt()
  @IsPositive()
  @IsNotEmpty({ message: 'El ID del docente es obligatorio' })
  docenteId: number;

  @IsInt()
  @IsPositive()
  @IsNotEmpty({ message: 'El ID del creador (Admin/Director) es obligatorio' })
  creadoPor: number;
}
