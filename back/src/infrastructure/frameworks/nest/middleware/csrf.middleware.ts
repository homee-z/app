import type { NextFunction, Request, Response } from 'express';

const STATE_CHANGING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

export function csrfProtectionMiddleware(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  if (STATE_CHANGING_METHODS.has(req.method)) {
    const hasAuthCookie = Boolean(
      req.cookies?.['access_token'] ||
        req.cookies?.['refresh_token'] ||
        req.cookies?.['2fa_pending'],
    );
    if (
      hasAuthCookie &&
      req.headers['x-requested-with'] !== 'XMLHttpRequest'
    ) {
      res.status(403).json({
        statusCode: 403,
        message: 'En-tête CSRF manquant ou invalide',
      });
      return;
    }
  }
  next();
}

