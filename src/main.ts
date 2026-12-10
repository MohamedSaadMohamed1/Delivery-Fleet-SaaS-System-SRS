import 'dotenv/config';
import 'reflect-metadata';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import * as express from 'express';
import { AppModule } from './app.module';

async function bootstrap() {
  // Production fail-fast secret validation
  if (process.env.ENFORCE_PRODUCTION_SECRETS === 'true') {
    const requiredSecrets = ['JWT_SECRET', 'JWT_REFRESH_SECRET', 'DATABASE_URL'];
    const weakDefaults = ['CHANGE_ME', 'asateel_prod_jwt_9f3c7e2a', 'asateel_minio_admin'];
    for (const key of requiredSecrets) {
      const val = process.env[key] || '';
      if (!val || weakDefaults.some((w) => val.includes(w))) {
        throw new Error(
          `[SECURITY FATAL] Missing or weak production secret for ${key}. Configure .env.production before starting.`,
        );
      }
    }
  }

  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    logger: ['log', 'error', 'warn'],
  });

  // Security headers (Helmet)
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  );

  // HttpOnly JWT cookies parser
  app.use(cookieParser());

  // Restricted CORS whitelist (NEVER origin: '*' in production)
  const allowedOrigins = (
    process.env.ALLOWED_ORIGINS || 'http://localhost:3033,http://127.0.0.1:3033'
  )
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  const allowTunnelOrigins = process.env.ENFORCE_PRODUCTION_SECRETS !== 'true';
  app.enableCors({
    origin: (origin, callback) => {
      if (
        !origin ||
        allowedOrigins.includes(origin) ||
        (allowTunnelOrigins && /^https:\/\/[a-z0-9-]+\.trycloudflare\.com$/i.test(origin))
      ) {
        return callback(null, true);
      }
      return callback(new Error(`CORS blocked origin: ${origin}`), false);
    },
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
    allowedHeaders: 'Content-Type,Authorization,Accept,X-Client-App,Idempotency-Key,X-Idempotency-Key',
    exposedHeaders: 'X-Idempotency-Replayed,Content-Disposition',
    credentials: true,
  });

  // Strict DTO validation pipe
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
    }),
  );

  // Bounded JSON payload size for base64 document/custody image uploads
  app.use(express.json({ limit: '15mb' }));
  app.use(express.urlencoded({ limit: '15mb', extended: true }));

  // NOTE: Public static /uploads/ folder is permanently DISABLED.
  // All driver documents & custody photos are served strictly via private S3/R2/MinIO 15-min Signed URLs.

  const port = Number(process.env.PORT || 4044);
  await app.listen(port);
  console.log('====================================================================');
  console.log('Asateel Fleet ERP — Production NestJS Backend (PostgreSQL 16 + RLS)');
  console.log(`REST API Base   : http://localhost:${port}/api`);
  console.log(`Object Storage  : Private S3/MinIO (${process.env.S3_BUCKET || 'asateel-private-docs'}) — 15m Signed URLs`);
  console.log(`Allowed Origins : ${allowedOrigins.join(', ')}`);
  console.log('====================================================================');
}

bootstrap();
