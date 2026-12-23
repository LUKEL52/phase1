import { Router } from 'express';
import { validateSmsDispatch, validateSmsTopUp } from '../../../shared/phase6Validation.ts';
import type { ServerEnvConfig } from '../../config/env.ts';
import { HttpError } from '../../middleware/errorHandler.ts';
import {
  createRequireAuth,
  requirePermission,
  type RequestWithAuth,
} from '../../middleware/requireAuth.ts';
import { resolveTenantContext } from '../../middleware/tenantContext.ts';
import type { AuditRepository } from '../audit/repository.ts';
import type { AuthService } from '../auth/service.ts';
import type { SmsRepository } from './repository.ts';

function assertDb(configured: boolean) {
  if (!configured) {
    throw new HttpError(
      503,
      'DATABASE_NOT_CONFIGURED',
      'MySQL is not configured yet. Set DATABASE_URL in .env and run Prisma migrations.',
    );
  }
}

function readRequestId(res: { locals: Record<string, unknown> }): string | undefined {
  return typeof res.locals.requestId === 'string' ? res.locals.requestId : undefined;
}

export function createSmsRouter(deps: {
  authService: AuthService;
  smsRepo: SmsRepository;
  auditRepo: AuditRepository;
  env: ServerEnvConfig;
}) {
  const router = Router();
  router.use(createRequireAuth(deps.authService));

  // Platform Super Admin: view all school SMS wallets & record credit top-ups
  router.get('/wallets', requirePermission('platform.sms.manage'), async (_req, res, next) => {
    try {
      assertDb(deps.env.databaseConfigured);
      const data = await deps.smsRepo.listAllWallets();
      res.status(200).json({ data });
    } catch (err) {
      next(err);
    }
  });

  router.post('/top-up', requirePermission('platform.sms.manage'), async (req: RequestWithAuth, res, next) => {
    try {
      assertDb(deps.env.databaseConfigured);
      const v = validateSmsTopUp(req.body ?? {});
      if (!v.ok || !v.value) {
        next(new HttpError(400, 'VALIDATION_ERROR', 'Check SMS top-up fields.', v.errors));
        return;
      }
      const result = await deps.smsRepo.topUpWallet({
        ...v.value,
        recordedByUserId: req.auth!.userId,
      });
      await deps.auditRepo.append({
        actorUserId: req.auth!.userId,
        schoolId: v.value.schoolId,
        action: 'sms.wallet.topped_up',
        resourceType: 'sms_wallet',
        resourceId: result.wallet.id,
        metadata: { credits: v.value.credits, amountGhs: v.value.amountGhs },
        requestId: readRequestId(res),
      });
      res.status(201).json({ data: result });
    } catch (err) {
      next(err);
    }
  });

  // School-scoped wallet, ledger, and dispatch logs
  router.get(
    '/my-wallet',
    resolveTenantContext,
    requirePermission('school.sms.read'),
    async (req: RequestWithAuth, res, next) => {
      try {
        assertDb(deps.env.databaseConfigured);
        const [wallet, transactions, logs] = await Promise.all([
          deps.smsRepo.getOrCreateWallet(req.tenantContext!.schoolId),
          deps.smsRepo.listTransactions(req.tenantContext!.schoolId),
          deps.smsRepo.listDispatchLogs(req.tenantContext!.schoolId),
        ]);
        res.status(200).json({
          data: {
            wallet,
            transactions,
            logs,
            gatewayConfigured: Boolean(deps.env.smsConfigured),
            gatewayProvider: deps.env.smsProvider ?? null,
          },
        });
      } catch (err) {
        next(err);
      }
    },
  );

  router.post(
    '/dispatch',
    resolveTenantContext,
    requirePermission('school.sms.send'),
    async (req: RequestWithAuth, res, next) => {
      try {
        assertDb(deps.env.databaseConfigured);
        const v = validateSmsDispatch(req.body ?? {});
        if (!v.ok || !v.value) {
          next(new HttpError(400, 'VALIDATION_ERROR', 'Check SMS dispatch fields.', v.errors));
          return;
        }

        const gatewayConfigured = Boolean(deps.env.smsConfigured);
        const providerName = gatewayConfigured ? (deps.env.smsProvider ?? 'configured') : 'unconfigured';
        const status = gatewayConfigured ? 'sent' : 'queued_no_gateway';
        const providerNote = gatewayConfigured
          ? `Accepted by ${providerName} gateway adapter.`
          : 'Queued for delivery: set SMS_PROVIDER and SMS_API_KEY in server .env to enable live carrier dispatch.';

        try {
          const result = await deps.smsRepo.recordDispatch(req.tenantContext!.schoolId, {
            audience: v.value.audience,
            recipientCount: v.value.recipientCount,
            segments: v.value.segments,
            messagePreview: v.value.message,
            status,
            providerName,
            providerNote,
            createdByUserId: req.auth!.userId,
          });
          await deps.auditRepo.append({
            actorUserId: req.auth!.userId,
            schoolId: req.tenantContext!.schoolId,
            action: 'sms.batch.dispatched',
            resourceType: 'sms_dispatch_log',
            resourceId: result.log.id,
            metadata: {
              creditsUsed: result.log.creditsUsed,
              status: result.log.status,
              audience: result.log.audience,
            },
            requestId: readRequestId(res),
          });
          res.status(201).json({ data: result });
        } catch (err) {
          if (err instanceof Error && err.message === 'INSUFFICIENT_SMS_CREDITS') {
            next(
              new HttpError(
                409,
                'INSUFFICIENT_SMS_CREDITS',
                'Insufficient SMS credit balance for this batch. Request a credit top-up from the Platform Super Admin.',
              ),
            );
            return;
          }
          throw err;
        }
      } catch (err) {
        next(err);
      }
    },
  );

  return router;
}
