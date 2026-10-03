import {
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsPositive,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class CreateNotaDto {
  @IsInt()
  @IsPositive()
  @IsNotEmpty({ message: 'El ID de la inscripción es obligatorio' })
  inscripcionId: number;

  @IsInt()
  @Min(0, { message: 'El puntaje mínimo es 0' })
  @Max(100, { message: 'El puntaje máximo es 100' })
  @IsNotEmpty({ message: 'El puntaje es obligatorio' })
  puntaje: number;

  @IsString()
  @IsOptional()
  @MaxLength(255, {
    message: 'La observación no puede superar los 255 caracteres',
  })
  observacion?: string;
}
