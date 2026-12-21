import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    snapshot: false,
    preview: false,
  });


  app.enableCors({
  origin: (origin, callback) => {
    if (!origin) return callback(null, true);

    const isAllowed =
      /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin) ||
      /^http:\/\/(192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+)(:\d+)?$/.test(origin);

    if (isAllowed) return callback(null, true);
    return callback(new Error(`CORS bloqueado para origen: ${origin}`), false);
  },
  credentials: true,
});

await app.listen(Number(process.env.PORT) || 3001, '0.0.0.0');
}
bootstrap();