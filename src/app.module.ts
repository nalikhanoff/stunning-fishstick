import { ApolloServerPluginLandingPageLocalDefault } from '@apollo/server/plugin/landingPage/default';
import { ApolloDriver, ApolloDriverConfig } from '@nestjs/apollo';
import { Logger, Module } from '@nestjs/common';
import { GraphQLModule } from '@nestjs/graphql';
import {
  ApolloServerErrorCode,
  unwrapResolverError,
} from '@apollo/server/errors';
import { AppResolver } from './app.resolver.js';
import { AccountModule } from './modules/account/account.module.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { ModuleError } from './common/errors/module-error.js';
import { UserModule } from './modules/user/user.module.js';

const logger = new Logger();

@Module({
  imports: [
    GraphQLModule.forRoot<ApolloDriverConfig>({
      driver: ApolloDriver,
      autoSchemaFile: true,
      playground: false,
      plugins: [ApolloServerPluginLandingPageLocalDefault()],
      formatError(formattedError, error) {
        const originalError = unwrapResolverError(error);

        if (originalError instanceof ModuleError) {
          return {
            message: originalError.message,
            path: formattedError.path,
            extensions: { code: originalError.code },
          };
        }

        if (
          formattedError.extensions?.code !==
          ApolloServerErrorCode.INTERNAL_SERVER_ERROR
        ) {
          return formattedError;
        }

        logger.error(originalError);

        return {
          message: 'Internal server error',
          path: formattedError.path,
          extensions: { code: ApolloServerErrorCode.INTERNAL_SERVER_ERROR },
        };
      },
    }),
    PrismaModule,
    AccountModule,
    UserModule,
  ],
  providers: [AppResolver],
})
export class AppModule {}
