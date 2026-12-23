import { Router } from 'express';
import { HttpError } from '../middleware/errorHandler.ts';

const RESERVED_MODULE_PATHS = [
  '/auth',
  '/auth/*',
  '/schools',
  '/schools/*',
  '/students',
  '/students/*',
  '/teachers',
  '/teachers/*',
  '/parents',
  '/parents/*',
  '/classes',
  '/classes/*',
  '/exams',
  '/exams/*',
  '/report-cards',
  '/report-cards/*',
  '/fees',
  '/fees/*',
  '/subscriptions',
  '/subscriptions/*',
  '/communications',
  '/communications/*',
  '/sms',
  '/sms/*',
  '/certificates',
  '/certificates/*',
];

/**
 * Explicit fail-closed placeholders for Phase 2+ REST API routes.
 * Prevents misleading fake responses before authentication and database migrations exist.
 */
export function createReservedRoutesRouter() {
  const router = Router();

  router.all(RESERVED_MODULE_PATHS, (_req, _res, next) => {
    next(
      new HttpError(
        501,
        'NOT_IMPLEMENTED_PHASE_1',
        'This endpoint is reserved for a later phase and is not implemented in Phase 1.',
      ),
    );
  });

  return router;
}
