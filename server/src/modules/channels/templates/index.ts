import { NotificationEvent } from '../types.js';

export interface RenderedTemplates {
  email: {
    subject: string;
    text: string;
    html: string;
  };
  sms: {
    text: string;
    dltTemplateId?: string;
  };
  whatsapp: {
    templateName: string;
    parameters: string[];
  };
}

export function renderTemplates(
  event: NotificationEvent,
  data: Record<string, unknown>,
  unsubscribeUrl?: string
): RenderedTemplates {
  const brandName = 'Bandhanika';
  const portalUrl = process.env.CLIENT_URL || 'http://localhost:5173';
  const unsubText = unsubscribeUrl
    ? `\n\nTo manage your alerts or unsubscribe, visit: ${unsubscribeUrl}`
    : '';

  switch (event) {
    case 'interest_received':
      return {
        email: {
          subject: `[${brandName}] You received a new matrimonial interest`,
          text: `Hello,\n\nA member has expressed interest in your profile on Bandhanika.\n\nSign in to review their profile and respond safely:\n${portalUrl}/interests${unsubText}`,
          html: `<p>Hello,</p><p>A member has expressed interest in your profile on <strong>${brandName}</strong>.</p><p><a href="${portalUrl}/interests" style="display:inline-block;padding:10px 18px;background:#C81E3D;color:#fff;text-decoration:none;border-radius:6px;">Review Interest</a></p>${unsubscribeUrl ? `<p style="font-size:12px;color:#888;">Unsubscribe: <a href="${unsubscribeUrl}">${unsubscribeUrl}</a></p>` : ''}`,
        },
        sms: {
          // Strict lockscreen privacy: no names, no photos, no personal details
          text: `[${brandName}] You have a new connection interest waiting. Log in to review: ${portalUrl}/interests`,
          dltTemplateId: 'DLT_TE_INTEREST_RCVD_01',
        },
        whatsapp: {
          templateName: 'bandhanika_interest_received',
          parameters: ['a member', `${portalUrl}/interests`],
        },
      };

    case 'interest_accepted':
      return {
        email: {
          subject: `[${brandName}] Your interest was accepted!`,
          text: `Great news!\n\nYour matrimonial interest has been accepted. You can now chat safely on Bandhanika.\n\nView connection:\n${portalUrl}/connections${unsubText}`,
          html: `<p>Great news!</p><p>Your matrimonial interest has been accepted. You can now chat safely on <strong>${brandName}</strong>.</p><p><a href="${portalUrl}/connections" style="display:inline-block;padding:10px 18px;background:#C81E3D;color:#fff;text-decoration:none;border-radius:6px;">Open Connection</a></p>`,
        },
        sms: {
          text: `[${brandName}] Good news! Your connection request has been accepted. Chat now: ${portalUrl}/connections`,
          dltTemplateId: 'DLT_TE_INTEREST_ACPT_02',
        },
        whatsapp: {
          templateName: 'bandhanika_interest_accepted',
          parameters: [`${portalUrl}/connections`],
        },
      };

    case 'interest_declined':
      return {
        email: {
          subject: `[${brandName}] Update regarding your recent interest`,
          text: `Hello,\n\nA recent interest request was not accepted at this time. We encourage you to continue exploring other matching profiles on Bandhanika.\n\nExplore matches:\n${portalUrl}/matches${unsubText}`,
          html: `<p>Hello,</p><p>A recent interest request was not accepted at this time. We encourage you to continue exploring other matching profiles on <strong>${brandName}</strong>.</p><p><a href="${portalUrl}/matches">Explore Matches</a></p>`,
        },
        sms: {
          text: `[${brandName}] An update is available on your sent interest. Log in to view: ${portalUrl}/interests`,
          dltTemplateId: 'DLT_TE_INTEREST_DECL_03',
        },
        whatsapp: {
          templateName: 'bandhanika_interest_declined',
          parameters: [`${portalUrl}/matches`],
        },
      };

    case 'interest_expiring':
      return {
        email: {
          subject: `[${brandName}] Reminder: A pending interest is expiring soon`,
          text: `Hello,\n\nA pending interest on your Bandhanika profile will expire soon. Take a moment to respond or review:\n${portalUrl}/interests${unsubText}`,
          html: `<p>Hello,</p><p>A pending interest on your Bandhanika profile will expire soon. Take a moment to review before it expires.</p><p><a href="${portalUrl}/interests">Review Pending</a></p>`,
        },
        sms: {
          text: `[${brandName}] A pending interest is expiring soon. Respond here: ${portalUrl}/interests`,
          dltTemplateId: 'DLT_TE_INTEREST_EXP_04',
        },
        whatsapp: {
          templateName: 'bandhanika_interest_expiring',
          parameters: [`${portalUrl}/interests`],
        },
      };

    case 'message_received':
      return {
        email: {
          subject: `[${brandName}] You have a new message`,
          text: `Hello,\n\nYou have received a new message from a connected match on Bandhanika.\n\nOpen Messages:\n${portalUrl}/messages${unsubText}`,
          html: `<p>Hello,</p><p>You have received a new message from a connected match on <strong>${brandName}</strong>.</p><p><a href="${portalUrl}/messages">Open Messages</a></p>`,
        },
        sms: {
          text: `[${brandName}] You have a new message from a connection. Read here: ${portalUrl}/messages`,
          dltTemplateId: 'DLT_TE_NEW_MESSAGE_05',
        },
        whatsapp: {
          templateName: 'bandhanika_new_message',
          parameters: [`${portalUrl}/messages`],
        },
      };

    case 'new_recommendation':
      return {
        email: {
          subject: `[${brandName}] New partner recommendations ready for you`,
          text: `Hello,\n\nWe have generated new daily recommendations aligned with your partner preferences.\n\nView matches:\n${portalUrl}/matches${unsubText}`,
          html: `<p>Hello,</p><p>We have generated new daily recommendations aligned with your partner preferences.</p><p><a href="${portalUrl}/matches">View Recommendations</a></p>`,
        },
        sms: {
          text: `[${brandName}] New compatible profiles found for you today! Check them at: ${portalUrl}/matches`,
          dltTemplateId: 'DLT_TE_NEW_RECS_06',
        },
        whatsapp: {
          templateName: 'bandhanika_new_recommendation',
          parameters: [`${portalUrl}/matches`],
        },
      };

    case 'security_alert':
      return {
        email: {
          subject: `[${brandName}] Security Alert: Important account activity detected`,
          text: `Security Notification\n\n${(data.message as string) || 'A security-sensitive event occurred on your Bandhanika account.'}\nTime: ${new Date().toISOString()}\n\nIf this was not you, please secure your account immediately:\n${portalUrl}/account`,
          html: `<p><strong>Security Notification</strong></p><p>${(data.message as string) || 'A security-sensitive event occurred on your Bandhanika account.'}</p><p><a href="${portalUrl}/account" style="color:red;font-weight:bold;">Review Account Security</a></p>`,
        },
        sms: {
          text: `[${brandName}] Security Alert: New login or security change detected on your account. Review immediately: ${portalUrl}/account`,
          dltTemplateId: 'DLT_TE_SECURITY_ALERT_07',
        },
        whatsapp: {
          templateName: 'bandhanika_security_alert',
          parameters: [`${portalUrl}/account`],
        },
      };

    case 'account_recovery_initiated':
      return {
        email: {
          subject: `[${brandName}] Account Recovery Initiated (72-Hour Cooling-Off Period)`,
          text: `Hello,\n\nAn account recovery request was initiated for your Bandhanika account.\nUnder our trust and safety rules, a 72-hour cooling-off period applies to protect against unauthorized account takeovers.\n\nCooling-off expires at: ${data.coolingOffUntil as string || 'in 72 hours'}.\nIf you did not make this request, contact us immediately at support@bandhanika.com.`,
          html: `<p><strong>Account Recovery Initiated</strong></p><p>A 72-hour security cooling-off period is in effect until <strong>${data.coolingOffUntil as string || '72 hours'}</strong>.</p><p>If this was not requested by you, contact our Grievance Officer immediately.</p>`,
        },
        sms: {
          text: `[${brandName}] Alert: Account recovery requested. A 72-hr cooling off applies. If this was not you, visit ${portalUrl}/account immediately.`,
          dltTemplateId: 'DLT_TE_RECOVERY_08',
        },
        whatsapp: {
          templateName: 'bandhanika_recovery_alert',
          parameters: [`${portalUrl}/account`],
        },
      };

    default:
      return {
        email: {
          subject: `[${brandName}] Notification`,
          text: `Hello,\n\nYou have a new notification on Bandhanika:\n${portalUrl}/dashboard${unsubText}`,
          html: `<p>Hello,</p><p>You have a new notification on <strong>${brandName}</strong>.</p><p><a href="${portalUrl}/dashboard">Visit Dashboard</a></p>`,
        },
        sms: {
          text: `[${brandName}] New notification waiting on your account: ${portalUrl}/dashboard`,
          dltTemplateId: 'DLT_TE_DEFAULT_09',
        },
        whatsapp: {
          templateName: 'bandhanika_default_notice',
          parameters: [`${portalUrl}/dashboard`],
        },
      };
  }
}
