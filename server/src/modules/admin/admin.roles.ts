export const ADMIN_ROLES = {
  SUPER_ADMIN: 'super_admin',
  PROFILE_VERIFICATION_ADMIN: 'profile_verification_admin',
  CUSTOMER_SUPPORT_ADMIN: 'customer_support_admin',
  PAYMENT_ADMIN: 'payment_admin',
  CONTENT_MODERATOR: 'content_moderator',
} as const;

export type AdminRoleName = (typeof ADMIN_ROLES)[keyof typeof ADMIN_ROLES];

export const ROLE_PERMISSIONS: Record<AdminRoleName, string[]> = {
  [ADMIN_ROLES.SUPER_ADMIN]: [
    'admin:users:manage',
    'admin:roles:manage',
    'settings:manage',
    'audit:view',
    'cms:manage',
    'reports:view',
    'reports:action',
    'moderation:action',
    'moderation:ban',
    'profiles:review',
    'photos:review',
    'verification:docs:view',
    'support:manage',
    'payments:manage',
    'users:view_basic',
  ],
  [ADMIN_ROLES.PROFILE_VERIFICATION_ADMIN]: [
    'profiles:review',
    'photos:review',
    'verification:docs:view',
    'verification:docs:review',
    'moderation:action', // can request re-verify
  ],
  [ADMIN_ROLES.CUSTOMER_SUPPORT_ADMIN]: [
    'support:manage',
    'users:view_basic',
    'cms:faqs:manage',
  ],
  [ADMIN_ROLES.PAYMENT_ADMIN]: [
    'payments:view',
    'payments:refund',
    'plans:manage',
    'entitlements:manage',
    'support:manage', // payment-related tickets
    'users:view_basic',
  ],
  [ADMIN_ROLES.CONTENT_MODERATOR]: [
    'reports:view',
    'reports:action',
    'moderation:action',
    'moderation:ban', // 2 reviewers required
    'photos:review',
    'appeals:review',
    'users:view_basic',
  ],
};
