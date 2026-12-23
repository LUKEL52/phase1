/**
 * Server-side environment loader.
 * Keep all private credentials exclusively inside server code.
 * Never import this file into React components or frontend modules.
 */

export interface ServerEnvConfig {
  nodeEnv: string;
  port: number;
  appUrl: string;
  corsAllowedOrigin: string | null;
  databaseConfigured: boolean;
  authConfigured: boolean;
  storageProvider: 'local' | 'gcs' | 's3';
  storageLocalDir: string;
}

function readOptionalEnv(name: string): string | null {
  const value = process.env[name];
  if (!value || value.trim().length === 0) {
    return null;
  }
  return value.trim();
}

export function loadServerEnv(): ServerEnvConfig {
  const portRaw = Number(process.env.PORT ?? '3000');
  const port = Number.isFinite(portRaw) && portRaw > 0 && portRaw <= 65535 ? portRaw : 3000;

  const storageRaw = readOptionalEnv('STORAGE_PROVIDER') ?? 'local';
  const storageProvider: ServerEnvConfig['storageProvider'] =
    storageRaw === 'gcs' || storageRaw === 's3' ? storageRaw : 'local';

  const hasSqlParams = Boolean(
    readOptionalEnv('SQL_HOST') &&
      readOptionalEnv('SQL_USER') &&
      readOptionalEnv('SQL_DB_NAME'),
  );

  const hasAuthSecret = Boolean(readOptionalEnv('SESSION_SIGNING_SECRET'));

  return {
    nodeEnv: readOptionalEnv('NODE_ENV') ?? 'development',
    port,
    appUrl: readOptionalEnv('APP_URL') ?? `http://localhost:${port}`,
    corsAllowedOrigin: readOptionalEnv('CORS_ALLOWED_ORIGIN'),
    databaseConfigured: hasSqlParams,
    authConfigured: hasAuthSecret,
    storageProvider,
    storageLocalDir: readOptionalEnv('STORAGE_LOCAL_DIR') ?? './var/uploads',
  };
}
