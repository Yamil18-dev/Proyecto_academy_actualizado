import {
  IsBoolean,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

export class CreateCarreraDto {
  @IsString()
  @IsNotEmpty({ message: 'El nombre de la carrera es obligatorio' })
  @MaxLength(120)
  nombre: string;

  @IsString()
  @IsOptional()
  descripcion?: string;

  @IsBoolean()
  @IsOptional()
  estado?: boolean;
}
