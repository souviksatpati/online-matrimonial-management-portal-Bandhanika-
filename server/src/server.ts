import { createApp } from './app.js';
import { config } from './config/index.js';
import { logger } from './utils/logger.js';

const app = createApp();

const server = app.listen(config.PORT, () => {
  logger.info({
    msg: `Applicant Matrimonial Portal Server running on port ${config.PORT}`,
    environment: config.NODE_ENV,
    port: config.PORT,
  });
});

// Graceful shutdown handling
const shutdown = () => {
  logger.info({ msg: 'Received termination signal, shutting down gracefully...' });
  server.close(() => {
    logger.info({ msg: 'HTTP server closed.' });
    process.exit(0);
  });

  // Force shutdown after 10s if hanging
  setTimeout(() => {
    logger.error({ msg: 'Forced shutdown after timeout.' });
    process.exit(1);
  }, 10000);
};

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);

export default server;

