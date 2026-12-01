import process from 'node:process';
import express, { type Request, type Response, type Router } from 'express';
import {
  extractBearerToken,
  verifyFirebaseIdToken,
  type VerifiedLearner,
  type VerifyIdTokenFn,
} from './firebaseAuthVerify.ts';

export interface StagingConfig {
  privateStagingEnabled: boolean;
  allowlistCount: number;
  allowSearchIndexing: boolean;
}

export function parseApprovedReviewerEmails(
  env: Record<string, string | undefined> = process.env
): Set<string> {
  const raw = (env.STAGING_REVIEWER_EMAILS ?? '').trim();
  const emails = new Set<string>();
  if (!raw) return emails;

  for (const part of raw.split(/[\s,;]+/)) {
    const normalized = part.trim().toLowerCase();
    if (normalized && normalized.includes('@') && normalized.length <= 254) {
      emails.add(normalized);
    }
  }
  return emails;
}

export function getStagingConfig(
  env: Record<string, string | undefined> = process.env
): StagingConfig {
  const allowlist = parseApprovedReviewerEmails(env);
  return {
    privateStagingEnabled: allowlist.size > 0,
    allowlistCount: allowlist.size,
    allowSearchIndexing: (env.ALLOW_SEARCH_INDEXING ?? '').trim().toLowerCase() === 'true',
  };
}

export function isApprovedStagingReviewer(
  learner: VerifiedLearner,
  env: Record<string, string | undefined> = process.env
): boolean {
  const allowlist = parseApprovedReviewerEmails(env);
  if (allowlist.size === 0) {
    return true;
  }
  if (!learner.emailVerified || !learner.email) {
    return false;
  }
  return allowlist.has(learner.email.trim().toLowerCase());
}

export function createStagingRouter(options?: {
  env?: Record<string, string | undefined>;
  verifyIdToken?: VerifyIdTokenFn;
}): Router {
  const router = express.Router();
  const getEnv = () => options?.env ?? process.env;
  const verifyIdToken: VerifyIdTokenFn =
    options?.verifyIdToken ?? ((token) => verifyFirebaseIdToken(token));

  router.get('/api/staging/status', (_req: Request, res: Response) => {
    const config = getStagingConfig(getEnv());
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      ok: true,
      privateStagingEnabled: config.privateStagingEnabled,
      mode: config.privateStagingEnabled ? 'private_staging' : 'open_preview',
      paymentMode: 'test',
    });
  });

  router.get('/api/staging/verify', async (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    const env = getEnv();
    const config = getStagingConfig(env);

    if (!config.privateStagingEnabled) {
      res.status(200).json({
        ok: true,
        privateStagingEnabled: false,
        approved: true,
        email: null,
      });
      return;
    }

    const token = extractBearerToken(req.headers.authorization);
    if (!token) {
      res.status(401).json({
        ok: false,
        code: 'AUTH_REQUIRED',
        approved: false,
        message: 'Sign in with an approved reviewer Google account to open this private staging preview.',
      });
      return;
    }

    let learner: VerifiedLearner;
    try {
      learner = await verifyIdToken(token);
    } catch (error) {
      res.status(401).json({
        ok: false,
        code: 'AUTH_REQUIRED',
        approved: false,
        message:
          error instanceof Error && error.message
            ? error.message
            : 'Could not verify your Google sign-in token. Please sign in again.',
      });
      return;
    }

    if (!isApprovedStagingReviewer(learner, env)) {
      res.status(403).json({
        ok: false,
        code: 'REVIEWER_ACCESS_REQUIRED',
        approved: false,
        email: learner.email,
        message:
          'This private staging preview is limited to approved reviewers. Your Google account is not on the staging reviewer list.',
      });
      return;
    }

    res.status(200).json({
      ok: true,
      privateStagingEnabled: true,
      approved: true,
      email: learner.email,
    });
  });

  return router;
}
