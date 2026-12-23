import express from 'express';
import { loadServerEnv, type ServerEnvConfig } from './config/env.ts';
import { errorHandler, notFoundApiHandler } from './middleware/errorHandler.ts';
import { createSecurityMiddleware } from './middleware/securityHeaders.ts';
import { createArchitectureRouter } from './routes/architectureRoutes.ts';
import { createHealthRouter } from './routes/healthRoutes.ts';
import { createReservedRoutesRouter } from './routes/placeholderRoutes.ts';

export function createApiApp(env: ServerEnvConfig = loadServerEnv()) {
  const app = express();

  app.disable('x-powered-by');
  app.use(createSecurityMiddleware(env));
  app.use(express.json({ limit: '1mb' }));

  app.use('/api', createHealthRouter(env));
  app.use('/api/v1/architecture', createArchitectureRouter());
  app.use('/api/v1', createReservedRoutesRouter());

  // Catch any unknown /api route before falling through to SPA index.html
  app.use('/api', notFoundApiHandler);
  app.use(errorHandler);

  return app;
}
