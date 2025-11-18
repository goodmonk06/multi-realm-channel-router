import Fastify, { FastifyInstance } from 'fastify';
import cors from '@fastify/cors';
import { env } from './config/env';
import { connectDatabase, disconnectDatabase } from './config/database';
import { registerRoutes } from './routes';
import { globalErrorHandler } from './lib/errors';
import { metrics } from './lib/metrics';

export async function buildServer(): Promise<FastifyInstance> {
  const server = Fastify({
    logger: {
      level: env.NODE_ENV === 'development' ? 'info' : 'warn',
      transport:
        env.NODE_ENV === 'development'
          ? {
              target: 'pino-pretty',
              options: {
                translateTime: 'HH:MM:ss Z',
                ignore: 'pid,hostname',
              },
            }
          : undefined,
    },
  });

  // Register global error handler
  server.setErrorHandler(globalErrorHandler);

  // Register CORS
  await server.register(cors, {
    origin: true,
  });

  // Health check
  server.get('/health', async () => {
    return { status: 'ok', timestamp: new Date().toISOString() };
  });

  // Metrics endpoint
  server.get('/metrics', async () => {
    const allMetrics = metrics.getMetrics();
    return {
      metrics: allMetrics,
      summary: {
        totalMessages: metrics.getCounter('messages_routed_total'),
        totalApiRequests: metrics.getCounter('api_requests_total'),
      },
    };
  });

  // Register API routes
  await registerRoutes(server);

  // Graceful shutdown
  const listeners = ['SIGINT', 'SIGTERM'];
  listeners.forEach((signal) => {
    process.on(signal, async () => {
      console.log(`\n${signal} received, shutting down gracefully...`);
      await server.close();
      await disconnectDatabase();
      process.exit(0);
    });
  });

  return server;
}

export async function startServer() {
  try {
    await connectDatabase();

    const server = await buildServer();
    const port = parseInt(env.PORT, 10);

    await server.listen({ port, host: '0.0.0.0' });

    console.log(`🚀 Server is running on http://localhost:${port}`);
    console.log(`📊 Health check: http://localhost:${port}/health`);
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}
