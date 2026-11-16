import {
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  IsInt,
} from 'class-validator';
import { Type } from 'class-transformer';

export class CreateLibroDto {
  @IsString()
  @IsNotEmpty({ message: 'El nombre del libro es obligatorio' })
  @MaxLength(150)
  nombre: string;

  @IsString()
  @IsNotEmpty({ message: 'La categoría es obligatoria' })
  @MaxLength(100)
  categoria: string;

  @Type(() => Number)
  @IsInt({ message: 'El usuarioId debe ser un número' })
  usuarioId: number;

  @IsOptional()
  @IsString()
  portada?: string; // Llega en Base64 y se convierte a bytes

  @IsString()
  @IsNotEmpty({ message: 'El contenido es obligatorio' })
  contenido?: string; // URL o ruta del PDF
}
