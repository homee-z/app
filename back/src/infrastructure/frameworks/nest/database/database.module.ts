import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MIGRATIONS } from '../../../database/typeorm-paths';

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const url = config.get<string>('DATABASE_URL');
        if (!url) {
          throw new Error(
            'Variable d environnement DATABASE_URL manquante. Veuillez configurer DATABASE_URL dans votre fichier .env',
          );
        }

        const isProd = config.get<string>('NODE_ENV') === 'production';
        return {
          type: 'postgres',
          url,
          autoLoadEntities: true,
          synchronize: !isProd,
          migrations: MIGRATIONS,
          migrationsRun: isProd,
        };
      },
    }),
  ],
})
export class DatabaseModule {}
