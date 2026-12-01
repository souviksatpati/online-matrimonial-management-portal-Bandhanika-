import { Request } from 'express';
import { Prisma } from '@prisma/client';
import { prisma } from '../../services/prisma.js';
import { adminAuditService } from './admin.audit.service.js';
import { BadRequestError, NotFoundError } from '../../utils/errors.js';

export class AdminCmsService {
  async getCmsItems(params: { contentType?: string; isPublished?: boolean }) {
    const where: Record<string, unknown> = {};
    if (params.contentType) where.contentType = params.contentType;
    if (params.isPublished !== undefined) where.isPublished = params.isPublished;

    return prisma.cmsContent.findMany({
      where,
      orderBy: { updatedAt: 'desc' },
      include: {
        authorAdmin: {
          select: { id: true, fullName: true, email: true },
        },
      },
    });
  }

  async getCmsBySlug(slug: string) {
    const item = await prisma.cmsContent.findUnique({
      where: { slug },
      include: {
        authorAdmin: {
          select: { id: true, fullName: true, email: true },
        },
      },
    });
    if (!item) throw new NotFoundError(`CMS content with slug '${slug}' not found`);
    return item;
  }

  async upsertCmsItem(params: {
    slug: string;
    contentType: string;
    title: string;
    body: string;
    metadata?: Record<string, unknown>;
    isPublished?: boolean;
    authorAdminId: string;
    req?: Request;
  }) {
    if (!params.slug || !params.slug.trim()) throw new BadRequestError('Slug is required');
    if (!params.title || !params.title.trim()) throw new BadRequestError('Title is required');
    if (!params.body || !params.body.trim()) throw new BadRequestError('Body is required');

    // D11: Success stories require user's recorded consent before publishing
    if (params.contentType === 'success_story' && params.isPublished) {
      if (!params.metadata?.consentConfirmed) {
        throw new BadRequestError(
          'Success stories cannot be published without recorded user consent (metadata.consentConfirmed: true, D11/PRD).'
        );
      }
    }

    const slug = params.slug.trim().toLowerCase().replace(/[^a-z0-9-_]/g, '-');
    const isPublished = Boolean(params.isPublished);
    const publishedAt = isPublished ? new Date() : null;

    const item = await prisma.cmsContent.upsert({
      where: { slug },
      create: {
        slug,
        contentType: params.contentType,
        title: params.title.trim(),
        body: params.body.trim(),
        metadata: params.metadata || {},
        isPublished,
        authorAdminId: params.authorAdminId,
        publishedAt,
      },
      update: {
        contentType: params.contentType,
        title: params.title.trim(),
        body: params.body.trim(),
        metadata: params.metadata || {},
        isPublished,
        publishedAt: isPublished ? publishedAt : null,
      },
    });

    await adminAuditService.log({
      adminId: params.authorAdminId,
      action: 'cms_upsert',
      targetType: 'cms_content',
      targetId: slug,
      details: { contentType: params.contentType, isPublished },
      req: params.req,
    });

    return item;
  }

  async deleteCmsItem(adminId: string, slug: string, req?: Request) {
    const existing = await prisma.cmsContent.findUnique({ where: { slug } });
    if (!existing) throw new NotFoundError('CMS content not found');

    await prisma.cmsContent.delete({ where: { slug } });

    await adminAuditService.log({
      adminId,
      action: 'cms_delete',
      targetType: 'cms_content',
      targetId: slug,
      req,
    });

    return { success: true, message: `CMS content '${slug}' deleted` };
  }

  /**
   * System Settings Management (D10, D12)
   */
  async getSystemSettings() {
    const settings = await prisma.systemSetting.findMany();
    const map: Record<string, unknown> = {};
    for (const s of settings) {
      map[s.key] = s.value;
    }

    // Default matching weights if not set
    if (!map.matching_weights) {
      map.matching_weights = {
        age: 20,
        location: 15,
        education: 15,
        maritalStatus: 15,
        religion: 10,
        lifestyle: 10,
        height: 5,
        other: 10,
      };
    }
    if (map.manual_profile_approval_required === undefined) {
      map.manual_profile_approval_required = false;
    }
    if (map.enforce_male_21_age_rule === undefined) {
      map.enforce_male_21_age_rule = true;
    }

    return map;
  }

  async updateSystemSetting(adminId: string, key: string, value: Prisma.InputJsonValue, req?: Request) {
    if (!key) throw new BadRequestError('Setting key is required');

    const setting = await prisma.systemSetting.upsert({
      where: { key },
      create: { key, value },
      update: { value },
    });

    await adminAuditService.log({
      adminId,
      action: 'system_setting_update',
      targetType: 'system_setting',
      targetId: key,
      details: { value },
      req,
    });

    return setting;
  }
}

export const adminCmsService = new AdminCmsService();
