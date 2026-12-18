import { Module } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { ConfigModule } from '@nestjs/config';

import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from './prisma/prisma.module';
import { UsersModule } from './users/users.module';
import { AuthModule } from './auth/auth.module';
import { PerformanceAnalyticsModule } from './performance-analytics/performance-analytics.module';
import { PerformanceInterceptor } from './shared/interceptors/performance.interceptor';
import { StatsModule } from './stats/stats.module';
import { FeedModule } from './feed/feed.module';
import { NotesModule } from './notes/notes.module';
import { ProjectsModule } from './projects/projects.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    UsersModule,
    AuthModule,
    PerformanceAnalyticsModule,
    StatsModule,
    FeedModule,
    NotesModule,
    ProjectsModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    {
      provide: APP_INTERCEPTOR,
      useClass: PerformanceInterceptor,
    },
  ],
})
export class AppModule {}
