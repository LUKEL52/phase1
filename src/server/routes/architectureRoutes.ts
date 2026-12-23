import { Router } from 'express';
import {
  getArchitecturalModules,
  getPhase1Checklist,
  getRoleDefinitions,
} from '../modules/domainModules.ts';
import { HttpError } from '../middleware/errorHandler.ts';

export function createArchitectureRouter() {
  const router = Router();

  router.get('/modules', (_req, res) => {
    res.status(200).json({ data: getArchitecturalModules() });
  });

  router.get('/roles', (_req, res) => {
    res.status(200).json({ data: getRoleDefinitions() });
  });

  router.get('/phase1-status', (_req, res) => {
    res.status(200).json({ data: getPhase1Checklist() });
  });

  // Explicitly fail closed on unimplemented Phase 2+ tenant business endpoints.
  router.all(['/schools', '/schools/*', '/students', '/students/*', '/fees', '/fees/*'], (_req, _res, next) => {
    next(
      new HttpError(
        501,
        'NOT_IMPLEMENTED_PHASE_1',
        'This domain module is scheduled for a later phase after database provisioning and Phase 1 approval.',
      ),
    );
  });

  return router;
}
