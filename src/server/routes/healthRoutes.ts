import { Router } from 'express';
import type { HealthCheckResponse } from '../../shared/types.ts';
import type { ServerEnvConfig } from '../config/env.ts';

export function createHealthRouter(env: ServerEnvConfig) {
  const router = Router();

  router.get('/health', (_req, res) => {
    const payload: HealthCheckResponse = {
      status: 'ok',
      service: 'eduvo-api',
      environment: env.nodeEnv,
      phase: 'Phase 1 — Foundation',
      database: 'mysql',
      orm: 'prisma',
      databaseConfigured: env.databaseConfigured,
      databaseConnectionStatus: env.databaseConnectionStatus,
      authConfigured: env.authConfigured,
      storageProvider: env.storageProvider,
      timestamp: new Date().toISOString(),
    };
    res.status(200).json(payload);
  });

  return router;
}
