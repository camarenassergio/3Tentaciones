import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Validación global con class-validator
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist:       true,
      forbidNonWhitelisted: true,
      transform:       true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  // CORS — permite acceso desde el dashboard y la app móvil
  app.enableCors({
    origin: true,
    credentials: true,
  });

  // Prefijo global de la API
  app.setGlobalPrefix('api');

  const port = process.env.PORT ?? 3000;
  await app.listen(port);
  console.log(`🚀 3 Tentaciones API corriendo en: http://localhost:${port}/api`);
}

bootstrap();
