import { prisma } from '../../services/prisma.js';
import { AppError, NotFoundError } from '../../utils/errors.js';
import { getExcludedUserIds } from '../search/visibilityHelper.js';
import { toSearchCard } from '../search/search.service.js';

export class ShortlistService {
  async addShortlist(userId: string, targetUserId: string, privateNote?: string) {
    if (userId === targetUserId) {
      throw new AppError('You cannot shortlist your own profile.', 400);
    }

    const excluded = await getExcludedUserIds(userId);
    if (excluded.has(targetUserId)) {
      throw new NotFoundError('Profile not available.');
    }

    const target = await prisma.searchProfile.findUnique({ where: { userId: targetUserId } });
    if (!target || target.status !== 'ACTIVE') {
      throw new NotFoundError('Active profile not found.');
    }

    return prisma.shortlistedProfile.upsert({
      where: { userId_shortlistedUserId: { userId, shortlistedUserId: targetUserId } },
      create: {
        userId,
        shortlistedUserId: targetUserId,
        privateNote: privateNote?.slice(0, 300) || null,
      },
      update: {
        ...(privateNote !== undefined && { privateNote: privateNote.slice(0, 300) }),
      },
    });
  }

  async removeShortlist(userId: string, targetUserId: string) {
    await prisma.shortlistedProfile.deleteMany({
      where: { userId, shortlistedUserId: targetUserId },
    });
    return { removed: true };
  }

  async getShortlists(userId: string) {
    const excluded = await getExcludedUserIds(userId);
    const items = await prisma.shortlistedProfile.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });

    const targetIds = items
      .map((i: { shortlistedUserId: string }) => i.shortlistedUserId)
      .filter((id: string) => !excluded.has(id));

    const profiles = await prisma.searchProfile.findMany({
      where: { userId: { in: targetIds }, status: 'ACTIVE' },
    });
    const map = new Map(profiles.map((p: { userId: string }) => [p.userId, p]));

    return items
      .map((i: { id: string; shortlistedUserId: string; privateNote: string | null; createdAt: Date }) => {
        const prof = map.get(i.shortlistedUserId);
        if (!prof) return null;
        return {
          id: i.id,
          privateNote: i.privateNote,
          addedAt: i.createdAt.toISOString(),
          profile: toSearchCard(prof as Parameters<typeof toSearchCard>[0], userId),
        };
      })
      .filter(Boolean);
  }

  /**
   * Profile Views (PRD §7.2 & §7.4):
   * - `visited`: profiles the user recently viewed (90-day window)
   * - `viewers`: Who Viewed Me — reciprocal visibility rule:
   *   if owner disabled `profileViewVisibility`, returns count only (`viewers: []`).
   */
  async getProfileViews(userId: string, type: 'visited' | 'viewers') {
    const ninetyDaysAgo = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000);
    const excluded = await getExcludedUserIds(userId);

    if (type === 'visited') {
      const views = await prisma.profileView.findMany({
        where: { viewerId: userId, viewedAt: { gte: ninetyDaysAgo } },
        orderBy: { viewedAt: 'desc' },
        take: 50,
      });
      const ids = views
        .map((v: { profileId: string }) => v.profileId)
        .filter((id: string) => !excluded.has(id));
      const profiles = await prisma.searchProfile.findMany({
        where: { userId: { in: ids }, status: 'ACTIVE' },
      });
      const map = new Map(profiles.map((p: { userId: string }) => [p.userId, p]));

      return {
        reciprocalHidden: false,
        count: ids.length,
        items: views
          .map((v: { id: string; profileId: string; viewedAt: Date }) => {
            const prof = map.get(v.profileId);
            if (!prof) return null;
            return {
              id: v.id,
              viewedAt: v.viewedAt.toISOString(),
              profile: toSearchCard(prof as Parameters<typeof toSearchCard>[0], userId),
            };
          })
          .filter(Boolean),
      };
    }

    // `viewers` (Who Viewed Me)
    const ownerPrivacy = await prisma.privacySetting.findUnique({
      where: { userId },
      select: { profileViewVisibility: true },
    });

    const totalCount = await prisma.profileView.count({
      where: {
        profileId: userId,
        viewedAt: { gte: ninetyDaysAgo },
        viewerId: { notIn: Array.from(excluded) },
      },
    });

    if (ownerPrivacy && ownerPrivacy.profileViewVisibility === false) {
      return {
        reciprocalHidden: true,
        count: totalCount,
        items: [],
      };
    }

    const views = await prisma.profileView.findMany({
      where: {
        profileId: userId,
        viewedAt: { gte: ninetyDaysAgo },
        viewerId: { notIn: Array.from(excluded) },
      },
      orderBy: { viewedAt: 'desc' },
      take: 50,
    });

    const viewerIds = views.map((v: { viewerId: string }) => v.viewerId);
    const viewerPrivacies = await prisma.privacySetting.findMany({
      where: { userId: { in: viewerIds } },
      select: { userId: true, profileViewVisibility: true },
    });
    const hiddenViewers = new Set(
      viewerPrivacies
        .filter((p: { profileViewVisibility: boolean }) => p.profileViewVisibility === false)
        .map((p: { userId: string }) => p.userId)
    );

    const visibleViewerIds = viewerIds.filter((id: string) => !hiddenViewers.has(id));
    const profiles = await prisma.searchProfile.findMany({
      where: { userId: { in: visibleViewerIds }, status: 'ACTIVE' },
    });
    const map = new Map(profiles.map((p: { userId: string }) => [p.userId, p]));

    return {
      reciprocalHidden: false,
      count: totalCount,
      items: views
        .map((v: { id: string; viewerId: string; viewedAt: Date }) => {
          if (hiddenViewers.has(v.viewerId)) return null;
          const prof = map.get(v.viewerId);
          if (!prof) return null;
          return {
            id: v.id,
            viewedAt: v.viewedAt.toISOString(),
            profile: toSearchCard(prof as Parameters<typeof toSearchCard>[0], userId),
          };
        })
        .filter(Boolean),
    };
  }
}

export const shortlistService = new ShortlistService();
