import {
  Injectable,
  Logger,
  NotFoundException,
  OnModuleDestroy,
  OnModuleInit,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NotificationChannel, NotificationDeliveryStatus } from '@prisma/client';
import { Queue, Worker, type Job } from 'bullmq';
import Redis from 'ioredis';
import type { EnvConfig } from '../../config/env.validation';
import { PrismaService } from '../../prisma/prisma.service';
import type {
  ListNotificationsQueryDto,
  UpdateNotificationPreferenceDto,
} from './dto/notification.dto';
import { EmailService } from './email.service';

export const NOTIFICATIONS_QUEUE_NAME = 'shahnati-notifications';

interface EmailJobPayload {
  deliveryLogId: string;
  merchantId: string;
  recipientEmail: string;
  titleAr: string;
  titleEn: string;
  bodyAr: string;
  bodyEn: string;
}

@Injectable()
export class NotificationsService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(NotificationsService.name);
  private readonly redisUrl: string | undefined;
  private readonly isProd: boolean;
  private redisConn: Redis | null = null;
  private notifQueue: Queue<EmailJobPayload> | null = null;
  private notifWorker: Worker<EmailJobPayload> | null = null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly emailService: EmailService,
    configService: ConfigService<EnvConfig, true>,
  ) {
    const raw = configService.get('REDIS_URL', { infer: true });
    this.redisUrl = raw && raw.trim().length > 0 ? raw.trim() : undefined;
    this.isProd = configService.get('NODE_ENV', { infer: true }) === 'production';
  }

  async onModuleInit(): Promise<void> {
    if (!this.redisUrl) return;
    try {
      this.redisConn = new Redis(this.redisUrl, {
        maxRetriesPerRequest: null,
        lazyConnect: true,
        enableOfflineQueue: false,
      });
      this.redisConn.on('error', (err) => {
        this.logger.warn(`Notifications Redis error: ${err.message}`);
      });
      await this.redisConn.connect();

      this.notifQueue = new Queue<EmailJobPayload>(NOTIFICATIONS_QUEUE_NAME, {
        connection: this.redisConn,
      });

      this.notifWorker = new Worker<EmailJobPayload>(
        NOTIFICATIONS_QUEUE_NAME,
        async (job: Job<EmailJobPayload>) => {
          await this.processEmailDeliveryJob(
            job.data.deliveryLogId,
            job.data.merchantId,
            job.data,
          );
        },
        { connection: this.redisConn },
      );
    } catch (err) {
      this.logger.warn(
        `Notifications BullMQ worker disabled: ${err instanceof Error ? err.message : String(err)}`,
      );
    }
  }

  async onModuleDestroy(): Promise<void> {
    await this.notifWorker?.close();
    await this.notifQueue?.close();
    this.redisConn?.disconnect();
  }

  async dispatchNotification(params: {
    merchantId: string;
    userId?: string;
    recipientEmail?: string;
    type: string;
    titleAr: string;
    titleEn: string;
    bodyAr: string;
    bodyEn: string;
    referenceType?: string;
    referenceId?: string;
    idempotencyKey: string;
  }) {
    const pref = params.userId
      ? await this.prisma.notificationPreference.findUnique({
          where: {
            merchantId_userId_notificationType: {
              merchantId: params.merchantId,
              userId: params.userId,
              notificationType: params.type,
            },
          },
        })
      : null;

    const inAppEnabled = pref ? pref.inAppEnabled : true;
    const emailEnabled = pref ? pref.emailEnabled : true;

    let notification = null;
    if (inAppEnabled) {
      const existing = await this.prisma.notification.findUnique({
        where: {
          merchantId_idempotencyKey: {
            merchantId: params.merchantId,
            idempotencyKey: params.idempotencyKey,
          },
        },
      });
      notification =
        existing ??
        (await this.prisma.notification.create({
          data: {
            merchantId: params.merchantId,
            userId: params.userId ?? null,
            type: params.type,
            titleAr: params.titleAr,
            titleEn: params.titleEn,
            bodyAr: params.bodyAr,
            bodyEn: params.bodyEn,
            referenceType: params.referenceType ?? null,
            referenceId: params.referenceId ?? null,
            idempotencyKey: params.idempotencyKey,
          },
        }));
    }

    let deliveryLog = null;
    if (emailEnabled && params.recipientEmail) {
      const emailKey = `email:${params.idempotencyKey}`;
      const existingLog = await this.prisma.notificationDeliveryLog.findUnique({
        where: {
          merchantId_idempotencyKey: {
            merchantId: params.merchantId,
            idempotencyKey: emailKey,
          },
        },
      });
      if (existingLog) {
        return { notification, deliveryLog: existingLog };
      }

      if (this.isProd && !this.notifQueue) {
        throw new ServiceUnavailableException(
          'Notification queue (Redis/BullMQ) is required in production.',
        );
      }

      deliveryLog = await this.prisma.notificationDeliveryLog.create({
        data: {
          notificationId: notification?.id ?? null,
          merchantId: params.merchantId,
          userId: params.userId ?? null,
          channel: NotificationChannel.EMAIL,
          recipientEmail: params.recipientEmail,
          notificationType: params.type,
          status: NotificationDeliveryStatus.PENDING,
          idempotencyKey: emailKey,
        },
      });

      const jobPayload: EmailJobPayload = {
        deliveryLogId: deliveryLog.id,
        merchantId: params.merchantId,
        recipientEmail: params.recipientEmail,
        titleAr: params.titleAr,
        titleEn: params.titleEn,
        bodyAr: params.bodyAr,
        bodyEn: params.bodyEn,
      };

      if (this.notifQueue) {
        await this.notifQueue.add('send-email', jobPayload, {
          jobId: `notif-${deliveryLog.id}`,
          attempts: 3,
          backoff: { type: 'exponential', delay: 2000 },
        });
      } else {
        deliveryLog = await this.processEmailDeliveryJob(
          deliveryLog.id,
          params.merchantId,
          jobPayload,
        );
      }
    }

    return { notification, deliveryLog };
  }

  async processEmailDeliveryJob(
    deliveryLogId: string,
    merchantId: string,
    payload: EmailJobPayload,
  ) {
    const log = await this.prisma.notificationDeliveryLog.findFirst({
      where: { id: deliveryLogId, merchantId },
    });
    if (!log) {
      throw new NotFoundException('Notification delivery log not found');
    }

    // Idempotency guard: never re-send email on job re-delivery
    if (
      log.status === NotificationDeliveryStatus.SENT ||
      log.status === NotificationDeliveryStatus.SKIPPED_UNCONFIGURED ||
      log.status === NotificationDeliveryStatus.SKIPPED_PREFERENCE
    ) {
      return log;
    }

    // Retry policy guard: never exceed max configured attempts (3)
    if (log.attempts >= 3 && log.status === NotificationDeliveryStatus.FAILED) {
      return log;
    }

    await this.prisma.notificationDeliveryLog.update({
      where: { id: log.id },
      data: {
        attempts: { increment: 1 },
        lastAttemptAt: new Date(),
      },
    });

    try {
      const html = this.emailService.renderBilingualTemplate(payload);
      const res = await this.emailService.sendEmail({
        to: payload.recipientEmail,
        subject: `${payload.titleAr} | ${payload.titleEn}`,
        html,
        idempotencyKey: log.idempotencyKey,
      });

      if (res.status === 'SKIPPED_UNCONFIGURED') {
        return this.prisma.notificationDeliveryLog.update({
          where: { id: log.id },
          data: {
            status: NotificationDeliveryStatus.SKIPPED_UNCONFIGURED,
            errorMessage: res.message ?? 'Resend not configured',
          },
        });
      }

      return this.prisma.notificationDeliveryLog.update({
        where: { id: log.id },
        data: {
          status: NotificationDeliveryStatus.SENT,
          providerMessageId: res.providerMessageId ?? null,
          errorMessage: null,
          sentAt: new Date(),
        },
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Email delivery failed';
      await this.prisma.notificationDeliveryLog.update({
        where: { id: log.id },
        data: {
          status: NotificationDeliveryStatus.FAILED,
          errorMessage: msg,
        },
      });
      throw err;
    }
  }

  async listNotifications(
    merchantId: string,
    userId: string,
    query: ListNotificationsQueryDto,
  ) {
    const skip = (query.page - 1) * query.limit;
    const baseWhere = {
      merchantId,
      OR: [{ userId }, { userId: null }],
    };
    const where = {
      ...baseWhere,
      ...(query.unreadOnly ? { isRead: false } : {}),
    };

    const [items, total, unreadCount] = await Promise.all([
      this.prisma.notification.findMany({
        where,
        skip,
        take: query.limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.notification.count({ where }),
      this.prisma.notification.count({ where: { ...baseWhere, isRead: false } }),
    ]);

    return { items, total, unreadCount, page: query.page, limit: query.limit };
  }

  async markAsRead(notificationId: string, merchantId: string, userId: string) {
    const notif = await this.prisma.notification.findFirst({
      where: {
        id: notificationId,
        merchantId,
        OR: [{ userId }, { userId: null }],
      },
    });
    if (!notif) {
      throw new NotFoundException('Notification not found');
    }
    return this.prisma.notification.update({
      where: { id: notif.id },
      data: { isRead: true, readAt: notif.readAt ?? new Date() },
    });
  }

  async markAllAsRead(merchantId: string, userId: string) {
    const res = await this.prisma.notification.updateMany({
      where: {
        merchantId,
        isRead: false,
        OR: [{ userId }, { userId: null }],
      },
      data: { isRead: true, readAt: new Date() },
    });
    return { updatedCount: res.count };
  }

  async listPreferences(merchantId: string, userId: string) {
    return this.prisma.notificationPreference.findMany({
      where: { merchantId, userId },
      orderBy: { notificationType: 'asc' },
    });
  }

  async upsertPreference(
    merchantId: string,
    userId: string,
    dto: UpdateNotificationPreferenceDto,
  ) {
    return this.prisma.notificationPreference.upsert({
      where: {
        merchantId_userId_notificationType: {
          merchantId,
          userId,
          notificationType: dto.notificationType,
        },
      },
      update: {
        inAppEnabled: dto.inAppEnabled,
        emailEnabled: dto.emailEnabled,
      },
      create: {
        merchantId,
        userId,
        notificationType: dto.notificationType,
        inAppEnabled: dto.inAppEnabled,
        emailEnabled: dto.emailEnabled,
      },
    });
  }

  async getOperationalStatus() {
    const [pending, sent, failed, skipped] = await Promise.all([
      this.prisma.notificationDeliveryLog.count({ where: { status: 'PENDING' } }),
      this.prisma.notificationDeliveryLog.count({ where: { status: 'SENT' } }),
      this.prisma.notificationDeliveryLog.count({ where: { status: 'FAILED' } }),
      this.prisma.notificationDeliveryLog.count({
        where: { status: 'SKIPPED_UNCONFIGURED' },
      }),
    ]);

    return {
      emailProviderStatus: this.emailService.getStatus(),
      queueConnected: Boolean(this.notifQueue),
      counts: { pending, sent, failed, skipped },
    };
  }
}
