import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { SentryModule } from '@sentry/nestjs/setup';
import { AppController } from './app.controller';
import { HealthController } from './infrastructure/frameworks/nest/health/health.controller';
import { AppService } from './app.service';
import { DatabaseModule } from './infrastructure/frameworks/nest/database/database.module';
import { AuthModule } from './infrastructure/frameworks/nest/auth/auth.module';
import { UsersModule } from './infrastructure/frameworks/nest/users/users.module';
import { UsersHttpModule } from './infrastructure/frameworks/nest/users/users-http.module';
import { ShoppingListsModule } from './infrastructure/frameworks/nest/shopping-lists/shopping-lists.module';
import { HouseholdsModule } from './infrastructure/frameworks/nest/households/households.module';
import { MessagesModule } from './infrastructure/frameworks/nest/messages/messages.module';
import { BudgetModule } from './infrastructure/frameworks/nest/budget/budget.module';
import { RemindersModule } from './infrastructure/frameworks/nest/reminders/reminders.module';
import { ChoresModule } from './infrastructure/frameworks/nest/chores/chores.module';
import { EventsModule } from './infrastructure/frameworks/nest/events/events.module';
import { ContactModule } from './infrastructure/frameworks/nest/contact/contact.module';

@Module({
  imports: [
    SentryModule.forRoot(),
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env', '../.env'],
    }),
    DatabaseModule,
    AuthModule,
    UsersModule,
    UsersHttpModule,
    ShoppingListsModule,
    HouseholdsModule,
    MessagesModule,
    BudgetModule,
    RemindersModule,
    ChoresModule,
    EventsModule,
    ContactModule,
    ThrottlerModule.forRoot([
      {
        name: 'default',
        ttl: 60000,
        limit: 100,
      },
    ]),
  ],
  controllers: [AppController, HealthController],
  providers: [
    AppService,
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
