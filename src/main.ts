import { createApp } from './app';
import { config } from './infrastructure/config/env';
import { prisma } from './infrastructure/database/prisma.service';
import { logger } from './shared/utils/logger';

const main = async () => {
  try {
    const app = createApp();
    const server = app.listen(config.PORT, () => {
      logger.info(`🚀 Auth Backend Microservice listening on port ${config.PORT} [${config.NODE_ENV}]`);
      logger.info(`📖 OpenAPI Swagger docs available at http://localhost:${config.PORT}/api-docs`);
      logger.info(`❤️ Health check live at http://localhost:${config.PORT}/health`);
    });

    const gracefulShutdown = async (signal: string) => {
      logger.info(`Received ${signal}. Shutting down gracefully...`);
      server.close(async () => {
        logger.info('HTTP server closed.');
        try {
          await prisma.$disconnect();
          logger.info('Database connection closed.');
          process.exit(0);
        } catch (err: any) {
          logger.error(`Error during database disconnect: ${err.message}`);
          process.exit(1);
        }
      });

      setTimeout(() => {
        logger.error('Forced shutdown due to timeout');
        process.exit(1);
      }, 10000);
    };

    process.on('SIGINT', () => gracefulShutdown('SIGINT'));
    process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
  } catch (error: any) {
    logger.error(`Fatal application startup error: ${error.message}`);
    process.exit(1);
  }
};

main();
