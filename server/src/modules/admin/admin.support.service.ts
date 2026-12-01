import crypto from 'crypto';
import { Request } from 'express';
import { prisma } from '../../services/prisma.js';
import { config } from '../../config/index.js';
import { adminAuditService } from './admin.audit.service.js';
import { BadRequestError, NotFoundError } from '../../utils/errors.js';

export class AdminSupportService {
  /**
   * Create a support ticket (Applicant or Guest from Help Page, §10.5)
   */
  async createTicket(params: {
    userId?: string;
    guestEmail?: string;
    guestName?: string;
    category: string;
    subject: string;
    description: string;
    priority?: string;
  }) {
    if (!params.subject || !params.subject.trim()) {
      throw new BadRequestError('Subject is required');
    }
    if (!params.description || !params.description.trim()) {
      throw new BadRequestError('Description is required');
    }
    if (!params.userId && (!params.guestEmail || !params.guestName)) {
      throw new BadRequestError('Email and name are required for guest support tickets');
    }

    const year = new Date().getFullYear();
    const randomHex = crypto.randomBytes(3).toString('hex').toUpperCase();
    const ticketNumber = `TKT-${year}-${randomHex}`;

    const ticket = await prisma.supportRequest.create({
      data: {
        ticketNumber,
        userId: params.userId,
        guestEmail: params.guestEmail,
        guestName: params.guestName,
        category: params.category || 'other',
        subject: params.subject.trim(),
        description: params.description.trim(),
        priority: params.priority || 'normal',
        status: 'OPEN',
      },
    });

    return ticket;
  }

  async getTickets(params: {
    page?: number;
    limit?: number;
    status?: string;
    category?: string;
    priority?: string;
    assignedAdminId?: string;
  }) {
    const page = Math.max(1, params.page || 1);
    const limit = Math.min(50, Math.max(1, params.limit || 20));
    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = {};
    if (params.status) where.status = params.status;
    if (params.category) where.category = params.category;
    if (params.priority) where.priority = params.priority;
    if (params.assignedAdminId) where.assignedAdminId = params.assignedAdminId;

    const [total, tickets] = await Promise.all([
      prisma.supportRequest.count({ where }),
      prisma.supportRequest.findMany({
        where,
        skip,
        take: limit,
        orderBy: [{ priority: 'desc' }, { createdAt: 'desc' }],
        include: {
          user: {
            select: { id: true, matrimonyId: true, fullName: true, email: true },
          },
          assignedAdmin: {
            select: { id: true, fullName: true, email: true },
          },
          _count: { select: { messages: true } },
        },
      }),
    ]);

    return { total, page, limit, totalPages: Math.ceil(total / limit), tickets };
  }

  async getTicketById(ticketId: string) {
    const ticket = await prisma.supportRequest.findUnique({
      where: { id: ticketId },
      include: {
        user: {
          select: { id: true, matrimonyId: true, fullName: true, email: true, mobile: true },
        },
        assignedAdmin: {
          select: { id: true, fullName: true, email: true },
        },
        messages: {
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    if (!ticket) throw new NotFoundError('Support ticket not found');
    return ticket;
  }

  async addMessage(params: {
    ticketId: string;
    senderType: 'user' | 'admin' | 'guest';
    senderId?: string;
    senderName: string;
    message: string;
  }) {
    if (!params.message || !params.message.trim()) {
      throw new BadRequestError('Message cannot be empty');
    }

    const ticket = await prisma.supportRequest.findUnique({ where: { id: params.ticketId } });
    if (!ticket) throw new NotFoundError('Ticket not found');

    const msg = await prisma.supportTicketMessage.create({
      data: {
        ticketId: params.ticketId,
        senderType: params.senderType,
        senderId: params.senderId,
        senderName: params.senderName,
        message: params.message.trim(),
      },
    });

    // If admin replies, update status to WAITING_USER if it was OPEN
    if (params.senderType === 'admin' && ticket.status === 'OPEN') {
      await prisma.supportRequest.update({
        where: { id: params.ticketId },
        data: { status: 'WAITING_USER' },
      });
    }

    return msg;
  }

  async updateTicketStatus(params: {
    ticketId: string;
    adminId: string;
    status: string;
    assignedAdminId?: string;
    req?: Request;
  }) {
    const validStatuses = ['OPEN', 'IN_PROGRESS', 'WAITING_USER', 'RESOLVED', 'CLOSED'];
    if (!validStatuses.includes(params.status)) {
      throw new BadRequestError(`Invalid ticket status: ${params.status}`);
    }

    const data: Record<string, unknown> = { status: params.status };
    if (params.assignedAdminId !== undefined) {
      data.assignedAdminId = params.assignedAdminId || null;
    }
    if (['RESOLVED', 'CLOSED'].includes(params.status)) {
      data.resolvedAt = new Date();
    }

    const updated = await prisma.supportRequest.update({
      where: { id: params.ticketId },
      data,
    });

    await adminAuditService.log({
      adminId: params.adminId,
      action: 'support_ticket_update',
      targetType: 'support_request',
      targetId: params.ticketId,
      details: { newStatus: params.status, assignedAdminId: params.assignedAdminId },
      req: params.req,
    });

    return updated;
  }

  /**
   * Grievance Officer Details (§10.5, §18.1)
   */
  getGrievanceOfficerInfo() {
    return {
      title: 'Designated Grievance Officer',
      name: config.GRIEVANCE_OFFICER_NAME,
      email: config.GRIEVANCE_OFFICER_EMAIL,
      phone: config.GRIEVANCE_OFFICER_PHONE,
      address: 'Bandhanika Digital Services Pvt. Ltd., Kolkata, West Bengal, India',
      acknowledgementTargetHours: 24,
      resolutionTargetDays: 15,
      complianceNote: 'In accordance with Information Technology Act, 2000 and DPDP Act, 2023 principles.',
    };
  }
}

export const adminSupportService = new AdminSupportService();
