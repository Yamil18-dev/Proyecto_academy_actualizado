import { IsInt, Min } from 'class-validator';

export class AsignarUsuarioDto {
  @IsInt({ message: 'El usuarioId debe ser un número entero' })
  @Min(1)
  usuarioId: number;
}
