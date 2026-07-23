import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ScheduleModule } from '@nestjs/schedule';

import { AuthModule }          from './auth/auth.module';
import { HermanasModule }      from './hermanas/hermanas.module';
import { ProductosModule }     from './productos/productos.module';
import { ComandasModule }      from './comandas/comandas.module';
import { VentasModule }        from './ventas/ventas.module';
import { HealthModule }        from './health/health.module';

@Module({
  imports: [
    // Configuración de variables de entorno
    ConfigModule.forRoot({ isGlobal: true }),

    // Tareas programadas (alertas, backups)
    ScheduleModule.forRoot(),

    // Conexión a PostgreSQL
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (config: ConfigService) => ({
        type:           'postgres',
        url:            config.get<string>('DATABASE_URL'),
        entities:       [__dirname + '/**/*.entity{.ts,.js}'],
        synchronize:    false, // El esquema lo gestiona init.sql — no alterar en caliente
        logging:        config.get('NODE_ENV') === 'development',
        ssl:            false,
      }),
      inject: [ConfigService],
    }),

    // Módulos de negocio
    AuthModule,
    HermanasModule,
    ProductosModule,
    ComandasModule,
    VentasModule,
    HealthModule,
  ],
})
export class AppModule {}
