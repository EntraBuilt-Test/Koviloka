import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { AppModule } from './app.module';

async function bootstrap() {
  // rawBody: Razorpay webhooks are verified against the exact bytes received
  const app = await NestFactory.create(AppModule, { rawBody: true });

  app.setGlobalPrefix('api');
  app.use(helmet());
  app.use(cookieParser());
  app.enableCors({
    origin: (process.env.WEB_ORIGIN ?? 'http://localhost:3000').split(','),
    credentials: true, // refresh token travels in an httpOnly cookie
  });
  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
  );

  const docs = new DocumentBuilder()
    .setTitle('Koviloka API')
    .setDescription('Global Digital Archanai, Pooja & Darshan platform – Entraiot Solutions')
    .setVersion('0.1.0')
    .addBearerAuth()
    .build();
  SwaggerModule.setup('api/docs', app, SwaggerModule.createDocument(app, docs));

  const port = Number(process.env.PORT ?? process.env.API_PORT ?? 4000); // Render sets PORT
  await app.listen(port);
  console.log(`Koviloka API running on http://localhost:${port}/api  (docs: /api/docs)`);
}
bootstrap();
