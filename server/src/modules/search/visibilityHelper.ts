import { prisma } from '../../services/prisma.js';
import { config } from '../../config/index.js';

/**
 * Computes all userIds that must be mutually hidden from `viewerId`
 * due to `blocked_users` or `hidden_from_rules` (PRD §5.3, §10.1, §12.6).
 */
export async function getExcludedUserIds(viewerId: string): Promise<Set<string>> {
  const excluded = new Set<string>([viewerId]);

  // 1. Bidirectional blocks
  const blocks = await prisma.blockedUser.findMany({
    where: {
      OR: [{ blockerId: viewerId }, { blockedId: viewerId }],
    },
    select: { blockerId: true, blockedId: true },
  });

  for (const b of blocks) {
    excluded.add(b.blockerId === viewerId ? b.blockedId : b.blockerId);
  }

  // 2. Bidirectional hidden_from_rules (by matrimony_id, city, employer)
  const viewerProfile = await prisma.user.findUnique({
    where: { id: viewerId },
    select: {
      isDemo: true,
      matrimonyId: true,
      address: { select: { city: true } },
      careerDetails: { select: { companyName: true }, take: 1 },
      hiddenFromRules: { select: { ruleType: true, matchValue: true } },
    },
  });

  // 3. Demo isolation:
  // - Demo accounts see ONLY other demo accounts (never real members' data).
  // - Real accounts see demo profiles ONLY if SHOW_DEMO_PROFILES_TO_REAL_USERS=true.
  if (viewerProfile?.isDemo) {
    const realUsers = await prisma.user.findMany({
      where: { isDemo: false },
      select: { id: true },
    });
    for (const u of realUsers) excluded.add(u.id);
  } else if (!config.SHOW_DEMO_PROFILES_TO_REAL_USERS) {
    const demoUsers = await prisma.user.findMany({
      where: { isDemo: true },
      select: { id: true },
    });
    for (const u of demoUsers) excluded.add(u.id);
  }

  // Viewer's own rules -> find matching target users
  const myRules = viewerProfile?.hiddenFromRules || [];
  for (const r of myRules) {
    const val = r.matchValue.trim();
    if (!val) continue;
    if (r.ruleType === 'matrimony_id') {
      const target = await prisma.user.findUnique({
        where: { matrimonyId: val },
        select: { id: true },
      });
      if (target) excluded.add(target.id);
    } else if (r.ruleType === 'city') {
      const matches = await prisma.searchProfile.findMany({
        where: { city: { equals: val, mode: 'insensitive' } },
        select: { userId: true },
      });
      for (const m of matches) excluded.add(m.userId);
    } else if (r.ruleType === 'employer') {
      const matches = await prisma.careerDetail.findMany({
        where: { companyName: { equals: val, mode: 'insensitive' } },
        select: { userId: true },
      });
      for (const m of matches) excluded.add(m.userId);
    }
  }

  // Other users' rules that match viewer -> mutual silent exclusion
  const viewerCity = viewerProfile?.address?.city?.trim();
  const viewerEmployer = viewerProfile?.careerDetails?.[0]?.companyName?.trim();

  const conditions: Array<{ ruleType: string; matchValue: { equals: string; mode: 'insensitive' } }> = [];
  if (viewerProfile?.matrimonyId) {
    conditions.push({ ruleType: 'matrimony_id', matchValue: { equals: viewerProfile.matrimonyId, mode: 'insensitive' } });
  }
  if (viewerCity) {
    conditions.push({ ruleType: 'city', matchValue: { equals: viewerCity, mode: 'insensitive' } });
  }
  if (viewerEmployer) {
    conditions.push({ ruleType: 'employer', matchValue: { equals: viewerEmployer, mode: 'insensitive' } });
  }

  if (conditions.length > 0) {
    const matchingOtherRules = await prisma.hiddenFromRule.findMany({
      where: { OR: conditions },
      select: { userId: true },
    });
    for (const r of matchingOtherRules) {
      excluded.add(r.userId);
    }
  }

  return excluded;
}
