import { randomUUID } from 'node:crypto';

import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { App } from 'supertest/types';

import { AppModule } from 'src/app.module';
import { AuthService } from 'src/auth/auth.service';
import { PerformanceAnalyticsService } from 'src/performance-analytics/performance-analytics.service';
import { PrismaService } from 'src/prisma/prisma.service';

// Runs against the database from apps/api/.env, so only call routes that don't write to it.
describe('App (e2e)', () => {
  let app: INestApplication<App>;
  let accessTokenCookie: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      // the global interceptor would insert a performance_events row per request
      .overrideProvider(PerformanceAnalyticsService)
      .useValue({ record: jest.fn().mockResolvedValue(undefined) })
      .compile();

    app = moduleFixture.createNestApplication();
    // the same as in main.ts, which sets these outside the module
    app.use(cookieParser());
    app.setGlobalPrefix('api', { exclude: ['health'] });
    await app.init();

    // a user that doesn't exist, so it has no data
    const accessToken = app
      .get(AuthService)
      .signAccessToken(randomUUID(), 'e2e-user');
    accessTokenCookie = `access_token=${accessToken}`;
  });

  afterAll(async () => {
    await app.get(PrismaService).$disconnect();
    await app.close();
  });

  it('GET /api without an access token is rejected', () => {
    return request(app.getHttpServer()).get('/api').expect(401);
  });

  it('GET /api with an access token returns the greeting', () => {
    return request(app.getHttpServer())
      .get('/api')
      .set('Cookie', accessTokenCookie)
      .expect(200)
      .expect('Hello World!');
  });

  it('GET /api/v1/stats/notes/totals reads from the database', () => {
    return request(app.getHttpServer())
      .get('/api/v1/stats/notes/totals')
      .set('Cookie', accessTokenCookie)
      .expect(200)
      .expect({
        message: 'Get notes totals successful',
        data: { total: 0 },
      });
  });
});
