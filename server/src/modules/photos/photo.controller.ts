import { Request, Response, NextFunction } from 'express';
import { photoService } from './photo.service.js';
import { AppError, UnauthorizedError } from '../../utils/errors.js';

export class PhotoController {
  async upload(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw new UnauthorizedError('Authentication required.');
      if (!req.file || !req.file.buffer) {
        throw new AppError('Please attach an image file.', 400);
      }
      const data = await photoService.uploadPhoto(req.user.id, req.file.buffer, req.body);
      res.status(201).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  async getMyPhotos(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw new UnauthorizedError('Authentication required.');
      const data = await photoService.getMyPhotos(req.user.id);
      res.json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  async updatePhoto(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw new UnauthorizedError('Authentication required.');
      const photoId = req.params.id || '';
      const data = await photoService.updatePhoto(req.user.id, photoId, req.body);
      res.json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  async reorderPhotos(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw new UnauthorizedError('Authentication required.');
      const data = await photoService.reorderPhotos(req.user.id, req.body);
      res.json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  async deletePhoto(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw new UnauthorizedError('Authentication required.');
      const photoId = req.params.id || '';
      const data = await photoService.deletePhoto(req.user.id, photoId);
      res.json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  async viewPhoto(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw new UnauthorizedError('Authentication required.');
      const photoId = req.params.photoId || '';
      const { buffer, contentType } = await photoService.serveAuthorizedPhoto(photoId, req.user.id, {
        exp: req.query.exp as string | undefined,
        thumb: req.query.thumb as string | undefined,
        size: req.query.size as string | undefined,
        sig: req.query.sig as string | undefined,
      });

      res.setHeader('Content-Type', contentType);
      res.setHeader('Cache-Control', 'private, max-age=3600');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.send(buffer);
    } catch (error) {
      next(error);
    }
  }

  async requestAccess(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw new UnauthorizedError('Authentication required.');
      const ownerId = req.params.profileId || '';
      const data = await photoService.requestPhotoAccess(req.user.id, ownerId);
      res.status(201).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  async getReceivedRequests(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw new UnauthorizedError('Authentication required.');
      const data = await photoService.getReceivedAccessRequests(req.user.id);
      res.json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  async decideAccess(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw new UnauthorizedError('Authentication required.');
      const requestId = req.params.id || '';
      const decision = req.params.decision as 'approve' | 'deny' | 'revoke';
      if (!['approve', 'deny', 'revoke'].includes(decision)) {
        throw new AppError('Invalid photo access decision.', 400);
      }
      const data = await photoService.decidePhotoAccess(req.user.id, requestId, decision);
      res.json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }
}

export const photoController = new PhotoController();
