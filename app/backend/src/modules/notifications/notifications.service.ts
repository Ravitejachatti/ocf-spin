import { Injectable, Logger } from '@nestjs/common';
import { Role } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { WhatsAppService } from './whatsapp.service';

const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';
const EXPO_BATCH_SIZE = 100;

// Module 12 — Notification: in-app DB inbox + optional Expo Push (FCM/APNs)
// and optional WhatsApp stub. Push is free/unlimited through Expo Push + FCM.
@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly whatsapp: WhatsAppService,
  ) {}

  async create(userId: string, type: string, title: string, body: string, linkPath?: string): Promise<void> {
    await this.prisma.notification.create({ data: { userId, type, title, body, linkPath } });
    // Also on WhatsApp for members who asked for it (does nothing while WHATSAPP_MODE is off).
    void this.whatsapp.sendNotice(userId, type, title, body);
    void this.sendExpoPush([userId], type, title, body, linkPath);
  }

  // The same notice to several people at once (for example everyone waiting for a product).
  async createForUsers(userIds: string[], type: string, title: string, body: string, linkPath?: string): Promise<void> {
    if (userIds.length === 0) return;
    await this.prisma.notification.createMany({ data: userIds.map((userId) => ({ userId, type, title, body, linkPath })) });
    for (const userId of userIds) void this.whatsapp.sendNotice(userId, type, title, body);
    void this.sendExpoPush(userIds, type, title, body, linkPath);
  }

  // Fans out to every active user holding a role — used for queue-style
  // events (a new case/article waiting for review) where there's no single
  // recipient, only "whoever's on duty."
  async notifyRole(role: Role, type: string, title: string, body: string, linkPath?: string): Promise<void> {
    const recipients = await this.prisma.user.findMany({ where: { role, isActive: true }, select: { id: true } });
    if (recipients.length === 0) return;
    const ids = recipients.map((r) => r.id);
    await this.prisma.notification.createMany({
      data: ids.map((userId) => ({ userId, type, title, body, linkPath })),
    });
    void this.sendExpoPush(ids, type, title, body, linkPath);
  }

  async registerDeviceToken(userId: string, token: string, platform: 'android' | 'ios' | 'web') {
    await this.prisma.devicePushToken.upsert({
      where: { token },
      create: { userId, token, platform },
      update: { userId, platform },
    });
    return { ok: true };
  }

  async removeDeviceToken(userId: string, token: string) {
    await this.prisma.devicePushToken.deleteMany({ where: { userId, token } });
    return { ok: true };
  }

  private async sendExpoPush(userIds: string[], type: string, title: string, body: string, linkPath?: string): Promise<void> {
    if (process.env.EXPO_PUSH_ENABLED === 'false') return;
    try {
      const devices = await this.prisma.devicePushToken.findMany({
        where: { userId: { in: userIds } },
        select: { token: true },
      });
      const tokens = devices.map((d) => d.token).filter((t) => t.startsWith('ExponentPushToken[') || t.startsWith('ExpoPushToken['));
      if (tokens.length === 0) return;

      for (let i = 0; i < tokens.length; i += EXPO_BATCH_SIZE) {
        const chunk = tokens.slice(i, i + EXPO_BATCH_SIZE);
        const messages = chunk.map((to) => ({
          to,
          sound: 'default',
          priority: 'high',
          channelId: 'alerts',
          title,
          body,
          data: { type, ...(linkPath ? { linkPath } : {}) },
        }));
        const res = await fetch(EXPO_PUSH_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify(messages),
          signal: AbortSignal.timeout(10_000),
        });
        if (!res.ok) {
          this.logger.warn(`Expo push failed (${res.status}): ${await res.text().catch(() => '')}`);
          continue;
        }
        const json = (await res.json().catch(() => null)) as {
          data?: Array<{ status?: string; message?: string; details?: { error?: string } }>;
        } | null;
        const tickets = Array.isArray(json?.data) ? json.data : [];
        const staleTokens: string[] = [];
        tickets.forEach((ticket, idx) => {
          if (ticket?.status === 'error') {
            const errCode = ticket.details?.error;
            if (errCode === 'DeviceNotRegistered') {
              staleTokens.push(chunk[idx]);
            } else {
              this.logger.warn(`Expo push ticket error (${errCode ?? 'unknown'}): ${ticket.message ?? ''}`);
            }
          }
        });
        if (staleTokens.length > 0) {
          await this.prisma.devicePushToken.deleteMany({ where: { token: { in: staleTokens } } });
          this.logger.log(`Removed ${staleTokens.length} stale DevicePushToken(s)`);
        }
      }
    } catch (err) {
      this.logger.warn(`Expo push error: ${(err as Error).message}`);
    }
  }

  async list(userId: string) {
    return this.prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }

  async unreadCount(userId: string): Promise<number> {
    return this.prisma.notification.count({ where: { userId, isRead: false } });
  }

  async markRead(id: string, userId: string): Promise<void> {
    await this.prisma.notification.updateMany({ where: { id, userId }, data: { isRead: true } });
  }

  async markAllRead(userId: string): Promise<void> {
    await this.prisma.notification.updateMany({ where: { userId, isRead: false }, data: { isRead: true } });
  }
}
