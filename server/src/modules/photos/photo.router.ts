import { Router, Request, Response, NextFunction } from 'express';
import multer from 'multer';
import { requireAuth } from '../../middleware/auth.js';
import { photoController } from './photo.controller.js';
import { AppError } from '../../utils/errors.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB max
    files: 1,
  },
});

function handleMulterUpload(req: Request, res: Response, next: NextFunction) {
  upload.single('photo')(req, res, (err: unknown) => {
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return next(new AppError('Image file size must be 5 MB or less.', 400));
      }
      return next(new AppError(err.message, 400));
    }
    if (err) {
      return next(err);
    }
    next();
  });
}

export const photoRouter = Router();
photoRouter.use(requireAuth);

photoRouter.post('/', handleMulterUpload, (req, res, next) => photoController.upload(req, res, next));
photoRouter.get('/me', (req, res, next) => photoController.getMyPhotos(req, res, next));
photoRouter.put('/reorder', (req, res, next) => photoController.reorderPhotos(req, res, next));
photoRouter.get('/view/:photoId', (req, res, next) => photoController.viewPhoto(req, res, next));
photoRouter.patch('/:id', (req, res, next) => photoController.updatePhoto(req, res, next));
photoRouter.delete('/:id', (req, res, next) => photoController.deletePhoto(req, res, next));

export const photoAccessRouter = Router();
photoAccessRouter.use(requireAuth);

photoAccessRouter.post('/:profileId', (req, res, next) => photoController.requestAccess(req, res, next));
photoAccessRouter.get('/received', (req, res, next) => photoController.getReceivedRequests(req, res, next));
photoAccessRouter.patch('/:id/:decision', (req, res, next) => photoController.decideAccess(req, res, next));
