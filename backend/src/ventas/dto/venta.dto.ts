import {
  IsString, IsNumber, IsOptional, IsUUID,
  IsArray, ValidateNested, Min,
} from 'class-validator';
import { Type } from 'class-transformer';

export class CreateDetalleVentaDto {
  @IsUUID()
  producto_id: string;

  @IsOptional() @IsUUID()
  hermana_id?: string;

  @IsNumber() @Min(1)
  cantidad: number;

  @IsNumber()
  precio_unitario: number;

  @IsOptional() @IsNumber()
  descuento?: number;
}

export class CreateVentaDto {
  @IsOptional() @IsUUID()
  comanda_id?: string;

  @IsNumber()
  total: number;

  @IsString()
  metodo_pago: 'efectivo' | 'tarjeta' | 'transferencia';

  @IsOptional() @IsString()
  mesero?: string;

  @IsOptional() @IsString()
  notas?: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateDetalleVentaDto)
  detalles: CreateDetalleVentaDto[];
}
