import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TypeOrmModuleOptions, TypeOrmOptionsFactory } from '@nestjs/typeorm';

@Injectable()
export class TypeOrmConfig implements TypeOrmOptionsFactory {
  constructor(private configService: ConfigService) {}

  createTypeOrmOptions(): TypeOrmModuleOptions {
    return {
      type: 'postgres',
      url: this.configService.get('DATABASE_URL'),
      host: this.configService.get('DB_HOST', 'localhost'),
      port: this.configService.get('DB_PORT', 5432),
      username: this.configService.get('DB_USERNAME', 'knowledgehub'),
      password: this.configService.get('DB_PASSWORD', 'knowledgehub123'),
      database: this.configService.get('DB_NAME', 'knowledgehub'),
      
      // Entity discovery
      entities: [__dirname + '/../**/*.entity{.ts,.js}'],
      migrations: [__dirname + '/../database/migrations/*{.ts,.js}'],
      
      // Synchronization (disable in production)
      synchronize: this.configService.get('NODE_ENV') !== 'production',
      
      // Logging
      logging: this.configService.get('NODE_ENV') === 'development',
      
      // SSL (for production)
      ssl: this.configService.get('NODE_ENV') === 'production' ? {
        rejectUnauthorized: false,
      } : false,
      
      // Connection pool
      extra: {
        connectionLimit: 10,
        acquireTimeout: 60000,
        timeout: 60000,
      },
      
      // Migration settings
      migrationsRun: this.configService.get('NODE_ENV') === 'production',
      migrationsTableName: 'migrations',
      
      // Cache settings
      cache: {
        duration: 30000, // 30 seconds
      },
    };
  }
} 