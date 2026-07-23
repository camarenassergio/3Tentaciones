import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Hermana } from './hermana.entity';
import { HermanasService } from './hermanas.service';
import { HermanasController } from './hermanas.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Hermana])],
  controllers: [HermanasController],
  providers: [HermanasService],
  exports: [HermanasService],
})
export class HermanasModule {}
