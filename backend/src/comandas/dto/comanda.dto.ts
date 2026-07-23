import {
  IsString, IsNotEmpty, IsInt, Min,
  IsArray, ValidateNested, IsOptional, IsUUID, IsNumber,
} from 'class-validator';
import { Type } from 'class-transformer';

export class ComandaItemDto {
  @IsUUID()
  producto_id: string;

  @IsInt() @Min(1)
  cantidad: number;

  @IsNumber({ maxDecimalPlaces: 2 })
  precio_unitario: number;

  @IsOptional() @IsArray()
  modificaciones?: string[];

  @IsOptional() @IsUUID()
  hermana_id?: string;
}

export class CreateComandaDto {
  @IsInt() @Min(1)
  mesa: number;

  @IsString() @IsNotEmpty()
  mesero: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ComandaItemDto)
  items: ComandaItemDto[];

  @IsOptional() @IsString()
  notas?: string;
}

export class UpdateEstadoDto {
  @IsString()
  estado: 'pendiente' | 'en_preparacion' | 'listo' | 'entregado' | 'cancelado';
}
