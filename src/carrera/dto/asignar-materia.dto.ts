import { IsInt, IsOptional, Min } from 'class-validator';

export class AsignarMateriaDto {
  @IsInt({ message: 'El materiaId debe ser un número entero' })
  @Min(1)
  materiaId: number;

  @IsInt()
  @Min(1)
  @IsOptional()
  semestre?: number;
}
