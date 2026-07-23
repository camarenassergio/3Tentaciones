import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Comanda } from './comanda.entity';
import { ComandaItem } from './comanda-item.entity';
import { ComandasService } from './comandas.service';
import { ComandasController } from './comandas.controller';
import { ComandasGateway } from './comandas.gateway';
import { ProductosModule } from '../productos/productos.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Comanda, ComandaItem]),
    ProductosModule,
  ],
  controllers: [ComandasController],
  providers: [ComandasService, ComandasGateway],
  exports: [ComandasService],
})
export class ComandasModule {}
