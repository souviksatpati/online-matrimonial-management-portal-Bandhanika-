import { prisma } from '../../services/prisma.js';
import { BadRequestError, NotFoundError } from '../../utils/errors.js';

export interface PrivacyUpdateInput {
  profileVisibility?: 'everyone' | 'connections' | 'hidden';
  nameDisplay?: 'first_last_initial' | 'full_name' | 'first_name_only';
  whoCanSendInterests?: 'all' | 'verified_only' | 'must_haves_only' | 'with_photo_only';
  firstMessageControl?: 'either' | 'initiator_only' | 'recipient_only';
  pauseInterests?: boolean;
  showOnlineStatus?: boolean;
  showLastSeen?: boolean;
  profileViewVisibility?: boolean;
  contactVisibility?: 'only_me' | 'connections';
  weightVisibility?: 'everyone' | 'connections' | 'only_me';
  casteVisibility?: 'everyone' | 'connections' | 'only_me';
  bloodGroupVisibility?: 'everyone' | 'connections' | 'only_me';
  disabilityVisibility?: 'everyone' | 'connections' | 'only_me';
  childrenVisibility?: 'everyone' | 'connections' | 'only_me';
  citizenshipVisibility?: 'everyone' | 'connections' | 'only_me';
  birthVisibility?: 'everyone' | 'connections' | 'only_me';
  incomeVisibility?: 'everyone' | 'connections' | 'only_me';
  companyVisibility?: 'everyone' | 'connections' | 'only_me';
  familyVisibility?: 'everyone' | 'connections' | 'only_me';
}

export class PrivacyService {
  /**
   * Get user's privacy settings (creates default row if missing)
   */
  async getPrivacySettings(userId: string) {
    let settings = await prisma.privacySetting.findUnique({
      where: { userId },
    });

    if (!settings) {
      settings = await prisma.privacySetting.create({
        data: { userId },
      });
    }

    return settings;
  }

  /**
   * Update privacy settings with server validation & SearchProfile synchronization
   */
  async updatePrivacySettings(userId: string, input: PrivacyUpdateInput) {
    await this.getPrivacySettings(userId); // Ensure row exists

    const updated = await prisma.$transaction(async (tx: typeof prisma) => {
      const s = await tx.privacySetting.update({
        where: { userId },
        data: {
          ...(input.profileVisibility && { profileVisibility: input.profileVisibility }),
          ...(input.nameDisplay && { nameDisplay: input.nameDisplay }),
          ...(input.whoCanSendInterests && { whoCanSendInterests: input.whoCanSendInterests }),
          ...(input.firstMessageControl && { firstMessageControl: input.firstMessageControl }),
          ...(typeof input.pauseInterests === 'boolean' && { pauseInterests: input.pauseInterests }),
          ...(typeof input.showOnlineStatus === 'boolean' && { showOnlineStatus: input.showOnlineStatus }),
          ...(typeof input.showLastSeen === 'boolean' && { showLastSeen: input.showLastSeen }),
          ...(typeof input.profileViewVisibility === 'boolean' && { profileViewVisibility: input.profileViewVisibility }),
          ...(input.contactVisibility && { contactVisibility: input.contactVisibility }),
          ...(input.weightVisibility && { weightVisibility: input.weightVisibility }),
          ...(input.casteVisibility && { casteVisibility: input.casteVisibility }),
          ...(input.bloodGroupVisibility && { bloodGroupVisibility: input.bloodGroupVisibility }),
          ...(input.disabilityVisibility && { disabilityVisibility: input.disabilityVisibility }),
          ...(input.childrenVisibility && { childrenVisibility: input.childrenVisibility }),
          ...(input.citizenshipVisibility && { citizenshipVisibility: input.citizenshipVisibility }),
          ...(input.birthVisibility && { birthVisibility: input.birthVisibility }),
          ...(input.incomeVisibility && { incomeVisibility: input.incomeVisibility }),
          ...(input.companyVisibility && { companyVisibility: input.companyVisibility }),
          ...(input.familyVisibility && { familyVisibility: input.familyVisibility }),
        },
      });

      // Synchronize search profile visibility if profileVisibility changed
      if (input.profileVisibility === 'hidden') {
        await tx.searchProfile.updateMany({
          where: { userId },
          data: { status: 'HIDDEN' },
        });
      } else if (input.profileVisibility === 'everyone' || input.profileVisibility === 'connections') {
        const userProf = await tx.profile.findUnique({ where: { userId } });
        if (userProf && userProf.status === 'ACTIVE') {
          await tx.searchProfile.updateMany({
            where: { userId },
            data: { status: 'ACTIVE' },
          });
        }
      }

      return s;
    });

    return updated;
  }

  /**
   * Get user's active "Hide My Profile From" rules
   */
  async getHiddenFromRules(userId: string) {
    return prisma.hiddenFromRule.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Add a new "Hide My Profile From" rule
   * Silent & mutual in effect per PRD 12.6
   */
  async addHiddenFromRule(userId: string, ruleType: 'matrimony_id' | 'city' | 'employer', matchValue: string) {
    const cleanedValue = matchValue.trim();
    if (!cleanedValue) {
      throw new BadRequestError('Match value is required');
    }

    if (ruleType === 'matrimony_id') {
      const upperId = cleanedValue.toUpperCase();
      const me = await prisma.user.findUnique({ where: { id: userId } });
      if (me && me.matrimonyId.toUpperCase() === upperId) {
        throw new BadRequestError('You cannot add your own Matrimony ID to hide rules');
      }
      return prisma.hiddenFromRule.create({
        data: {
          userId,
          ruleType,
          matchValue: upperId,
        },
      });
    }

    return prisma.hiddenFromRule.create({
      data: {
        userId,
        ruleType,
        matchValue: cleanedValue.toLowerCase(),
      },
    });
  }

  /**
   * Delete a "Hide My Profile From" rule
   */
  async deleteHiddenFromRule(userId: string, ruleId: string) {
    const rule = await prisma.hiddenFromRule.findUnique({ where: { id: ruleId } });
    if (!rule || rule.userId !== userId) {
      throw new NotFoundError('Hide rule not found or unauthorized');
    }

    await prisma.hiddenFromRule.delete({ where: { id: ruleId } });
    return { success: true, message: 'Hide rule removed successfully' };
  }
}

export const privacyService = new PrivacyService();
