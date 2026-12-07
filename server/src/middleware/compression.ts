import { Request, Response, NextFunction } from 'express';
import zlib from 'node:zlib';

/**
 * Lightweight gzip compression middleware for JSON and text API responses > 1 KB.
 */
export function gzipCompression(req: Request, res: Response, next: NextFunction) {
  const acceptEncoding = req.headers['accept-encoding'] || '';
  if (!acceptEncoding.includes('gzip')) {
    return next();
  }

  const origJson = res.json.bind(res);
  res.json = ((body: unknown) => {
    const jsonStr = JSON.stringify(body);
    if (jsonStr.length < 1024 || res.headersSent) {
      return origJson(body);
    }

    zlib.gzip(Buffer.from(jsonStr, 'utf8'), (err, compressed) => {
      if (err || res.headersSent) {
        origJson(body);
        return;
      }
      res.setHeader('Content-Encoding', 'gzip');
      res.setHeader('Vary', 'Accept-Encoding');
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Content-Length', compressed.length);
      res.end(compressed);
    });
    return res;
  }) as Response['json'];

  next();
}
