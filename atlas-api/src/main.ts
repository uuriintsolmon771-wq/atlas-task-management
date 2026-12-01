import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  const origins = (process.env.CORS_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);
  app.enableCors({ origin: origins, credentials: true });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, // DTO-д байхгүй талбарыг устгана
      transform: true, // query/body-г DTO төрөл рүү хөрвүүлнэ
      transformOptions: { enableImplicitConversion: false },
    }),
  );

  const config = new DocumentBuilder()
    .setTitle('Atlas Flow - Task Management API')
    .setDescription(
      'JWT-ээр хамгаалагдсан REST API. Authorize товчийг дараад /auth/login-оос авсан accessToken-оо оруулна.\n\n' +
        'Алдааны кодууд: 400 validation, 401 нэвтрээгүй/хүчингүй token, 403 эрхгүй, 404 олдсонгүй, 409 email давхцсан, 429 хэт олон хүсэлт.',
    )
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  SwaggerModule.setup('docs', app, SwaggerModule.createDocument(app, config));

  const port = Number(process.env.PORT) || 3000;
  await app.listen(port);
  console.log(`API:     http://localhost:${port}`);
  console.log(`Swagger: http://localhost:${port}/docs`);
}
bootstrap();
