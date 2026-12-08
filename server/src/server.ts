import { Server as SocketIOServer } from 'socket.io';
import { createApp } from './app.js';
import { config } from './config/index.js';
import { logger } from './utils/logger.js';
import { CONSTANTS } from './config/constants.js';
import { sessionService } from './modules/session/session.service.js';
import { setRealtimeEmitter } from './modules/messages/message.service.js';
import { ensureDatabaseReady } from './services/prisma.js';

async function bootstrap() {
  try {
    await ensureDatabaseReady();
  } catch (err) {
    console.error((err as Error).message);
    process.exit(1);
  }

  const app = createApp();

  const server = app.listen(config.PORT, () => {
    logger.info({
      msg: `Applicant Matrimonial Portal Server running on port ${config.PORT}`,
      environment: config.NODE_ENV,
      port: config.PORT,
    });
  });

// Attach Socket.IO for real-time chat when running as a long-lived Node server
const allowedOrigins = config.CORS_ALLOWED_ORIGINS.split(',').map((o) => o.trim());
const io = new SocketIOServer(server, {
  cors: {
    origin: allowedOrigins,
    credentials: true,
  },
});

io.use(async (socket, next) => {
  try {
    const cookieHeader = socket.handshake.headers.cookie || '';
    const match = cookieHeader.match(new RegExp(`(?:^|;\\s*)${CONSTANTS.SESSION_COOKIE_NAME}=([^;]+)`));
    const token = match?.[1] ? decodeURIComponent(match[1]) : null;
    if (!token) return next(new Error('Unauthorized'));
    const session = await sessionService.validateSession(token);
    if (!session) return next(new Error('Unauthorized'));
    socket.data.userId = session.user.id;
    return next();
  } catch {
    return next(new Error('Unauthorized'));
  }
});

io.on('connection', (socket) => {
  const userId = socket.data.userId as string | undefined;
  if (userId) {
    socket.join(`user:${userId}`);
  }
});

setRealtimeEmitter((userId, event, payload) => {
  io.to(`user:${userId}`).emit(event, payload);
});

// Graceful shutdown handling
const shutdown = () => {
  logger.info({ msg: 'Received termination signal, shutting down gracefully...' });
  io.close();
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
}

bootstrap();
