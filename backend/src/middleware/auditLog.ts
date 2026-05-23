import { Response, NextFunction } from 'express';
import AuditLog from '../models/AuditLog';
import { AuthRequest } from './auth';

/**
 * Returns an Express middleware that records an audit log entry
 * for every successful (2xx) response on the route it wraps.
 */
export const auditLog = (action: string, resourceType: string) => {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    const originalJson = res.json.bind(res);

    res.json = (body: any) => {
      // Fire-and-forget — never block the response
      if (res.statusCode >= 200 && res.statusCode < 300) {
        AuditLog.create({
          userId: req.user?.id ?? undefined,
          action,
          resourceType,
          resourceId: req.params?.id || (body?.data?._id ? String(body.data._id) : undefined),
          details: { method: req.method, path: req.path },
          ipAddress: req.ip,
          userAgent: req.get('user-agent'),
        }).catch(() => {
          // Swallow errors — audit logging should never break the main flow
        });
      }
      return originalJson(body);
    };

    next();
  };
};
