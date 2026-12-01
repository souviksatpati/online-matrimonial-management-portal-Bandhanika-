import { config } from '../../config/index.js';
import { logger } from '../../utils/logger.js';
import { verificationService } from '../verification/verification.service.js';

export function startVerificationRetentionScheduler(): void {
  if (config.NODE_ENV === 'test') return;

  const purge = async () => {
    try {
      const count = await verificationService.purgeExpiredSelfies();
      if (count > 0) logger.info({ count }, 'Expired verification selfies purged');
    } catch (error) {
      logger.error({ err: error }, 'Verification selfie retention job failed');
    }
  };

  void purge();
  setInterval(
    () => void purge(),
    config.VERIFICATION_RETENTION_CHECK_INTERVAL_MINUTES * 60 * 1000
  );
}
