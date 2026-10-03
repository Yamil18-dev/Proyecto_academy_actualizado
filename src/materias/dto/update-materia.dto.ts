import { PartialType } from '@nestjs/mapped-types';
import { CreateMateriaDto } from './create-materia.dto';
import { IsBoolean, IsOptional } from 'class-validator';

export class UpdateMateriaDto extends PartialType(CreateMateriaDto) {
  @IsBoolean()
  @IsOptional()
  estado?: boolean;
}
