import { config } from '../../config/index.js';
import { INotificationProvider, SendOtpParams, SendSecurityAlertParams } from './notification.interface.js';
import { ConsoleNotificationProvider } from './console.provider.js';

class NotificationService {
  private provider: INotificationProvider;

  constructor() {
    // Config selects the provider: defaults to console/mock
    switch (config.NOTIFICATION_PROVIDER) {
      case 'console':
      case 'mock':
      default:
        this.provider = new ConsoleNotificationProvider();
        break;
    }
  }

  // Allow swapping provider in unit tests
  public setProvider(provider: INotificationProvider): void {
    this.provider = provider;
  }

  public getProvider(): INotificationProvider {
    return this.provider;
  }

  public async sendOtp(params: SendOtpParams) {
    return this.provider.sendOtp(params);
  }

  public async sendSecurityAlert(params: SendSecurityAlertParams) {
    return this.provider.sendSecurityAlert(params);
  }
}

export const notificationService = new NotificationService();

