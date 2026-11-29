import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { OrderSource, OrderStatus, type Prisma } from '@prisma/client';
import Decimal from 'decimal.js';
import { requireTenantContext } from '../../common/context/tenant-context';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../audit/audit.module';
import type {
  CancelOrderDto,
  CreateOrderDto,
  ListOrdersQueryDto,
  OrderItemInputDto,
  UpdateOrderDto,
  UpdateOrderStatusDto,
} from './dto/order.dto';

const ALLOWED_ORDER_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  PENDING: ['CONFIRMED', 'PROCESSING', 'CANCELLED'],
  CONFIRMED: ['PROCESSING', 'READY_FOR_SHIPPING', 'CANCELLED'],
  PROCESSING: ['READY_FOR_SHIPPING', 'CANCELLED'],
  READY_FOR_SHIPPING: ['CANCELLED'],
  CANCELLED: [],
};

const NON_EDITABLE_STATUSES = new Set<OrderStatus>([
  OrderStatus.READY_FOR_SHIPPING,
  OrderStatus.CANCELLED,
]);

function parseNonNegativeDecimal(raw: string | undefined, field: string): Decimal {
  if (!raw || raw.trim().length === 0) return new Decimal(0);
  let val: Decimal;
  try {
    val = new Decimal(raw.trim());
  } catch {
    throw new BadRequestException(`Invalid decimal value for ${field}`);
  }
  if (!val.isFinite() || val.isNegative()) {
    throw new BadRequestException(`${field} must be a non-negative number`);
  }
  return val.toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
}

@Injectable()
export class OrdersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  private computeOrderFinancials(
    items: OrderItemInputDto[],
    shippingRaw?: string,
    discountRaw?: string,
    taxRaw?: string,
  ) {
    let subtotal = new Decimal(0);
    const computedItems = items.map((item) => {
      const unitPrice = parseNonNegativeDecimal(item.unitPrice, 'unitPrice');
      const itemDiscount = parseNonNegativeDecimal(item.discountAmount, 'item.discountAmount');
      const itemTax = parseNonNegativeDecimal(item.taxAmount, 'item.taxAmount');
      const lineGross = unitPrice.mul(item.quantity);
      const lineTotal = lineGross.minus(itemDiscount).plus(itemTax);
      if (lineTotal.isNegative()) {
        throw new BadRequestException(`Order item "${item.name}" total cannot be negative`);
      }
      subtotal = subtotal.plus(lineTotal);
      return {
        name: item.name.trim(),
        sku: item.sku?.trim() || null,
        externalProductId: item.externalProductId?.trim() || null,
        quantity: item.quantity,
        unitPrice: unitPrice.toFixed(2),
        discountAmount: itemDiscount.toFixed(2),
        taxAmount: itemTax.toFixed(2),
        totalAmount: lineTotal.toDecimalPlaces(2, Decimal.ROUND_HALF_UP).toFixed(2),
      };
    });

    const shippingAmount = parseNonNegativeDecimal(shippingRaw, 'shippingAmount');
    const discountAmount = parseNonNegativeDecimal(discountRaw, 'discountAmount');
    const taxAmount = parseNonNegativeDecimal(taxRaw, 'taxAmount');
    const totalAmount = subtotal.plus(shippingAmount).minus(discountAmount).plus(taxAmount);

    if (totalAmount.isNegative()) {
      throw new BadRequestException('Order totalAmount cannot be negative');
    }

    return {
      subtotal: subtotal.toDecimalPlaces(2, Decimal.ROUND_HALF_UP).toFixed(2),
      shippingAmount: shippingAmount.toFixed(2),
      discountAmount: discountAmount.toFixed(2),
      taxAmount: taxAmount.toFixed(2),
      totalAmount: totalAmount.toDecimalPlaces(2, Decimal.ROUND_HALF_UP).toFixed(2),
      computedItems,
    };
  }

  async createOrder(
    dto: CreateOrderDto,
    headerIdempotencyKey: string | undefined,
    meta: { ipAddress?: string; userAgent?: string; source?: OrderSource },
  ) {
    const tenant = requireTenantContext();
    return this.createOrderForMerchant(
      {
        merchantId: tenant.merchantId,
        actorUserId: tenant.userId,
        dto,
        idempotencyKey: headerIdempotencyKey ?? dto.idempotencyKey,
        source: meta.source ?? OrderSource.MANUAL,
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent,
      },
    );
  }

  async createOrderForMerchant(params: {
    merchantId: string;
    actorUserId: string;
    dto: CreateOrderDto;
    idempotencyKey?: string;
    source: OrderSource;
    ipAddress?: string;
    userAgent?: string;
  }) {
    const { merchantId, actorUserId, dto, idempotencyKey, source } = params;

    if (idempotencyKey) {
      const existingByKey = await this.prisma.order.findFirst({
        where: { merchantId, idempotencyKey },
        include: { items: true, customer: true, store: { select: { id: true, name: true, platform: true } } },
      });
      if (existingByKey) {
        return existingByKey;
      }
    }

    if (dto.storeId) {
      const store = await this.prisma.store.findFirst({
        where: { id: dto.storeId, merchantId, deletedAt: null },
        select: { id: true },
      });
      if (!store) {
        throw new NotFoundException('Store not found for this merchant');
      }
    }

    const existingOrderNum = await this.prisma.order.findFirst({
      where: { merchantId, orderNumber: dto.orderNumber.trim() },
      select: { id: true },
    });
    if (existingOrderNum) {
      throw new ConflictException(`Order number "${dto.orderNumber}" already exists`);
    }

    const financials = this.computeOrderFinancials(
      dto.items,
      dto.shippingAmount,
      dto.discountAmount,
      dto.taxAmount,
    );

    return this.prisma.$transaction(async (tx) => {
      const customerPhone = dto.customer.phone.trim();
      const customer = await tx.customer.upsert({
        where: { merchantId_phone: { merchantId, phone: customerPhone } },
        update: {
          name: dto.customer.name.trim(),
          email: dto.customer.email?.trim().toLowerCase() ?? undefined,
          city: dto.customer.city?.trim() ?? undefined,
          address: dto.customer.address?.trim() ?? undefined,
        },
        create: {
          merchantId,
          name: dto.customer.name.trim(),
          phone: customerPhone,
          email: dto.customer.email?.trim().toLowerCase() || null,
          city: dto.customer.city?.trim() || null,
          address: dto.customer.address?.trim() || null,
        },
      });

      const order = await tx.order.create({
        data: {
          merchantId,
          storeId: dto.storeId ?? null,
          customerId: customer.id,
          orderNumber: dto.orderNumber.trim(),
          externalOrderId: dto.externalOrderId?.trim() || null,
          status: OrderStatus.PENDING,
          paymentMethod: dto.paymentMethod,
          paymentStatus: dto.paymentStatus ?? 'PENDING',
          subtotal: financials.subtotal,
          shippingAmount: financials.shippingAmount,
          discountAmount: financials.discountAmount,
          taxAmount: financials.taxAmount,
          totalAmount: financials.totalAmount,
          currency: (dto.currency ?? 'SAR').toUpperCase(),
          customerNotes: dto.customerNotes?.trim() || null,
          source,
          idempotencyKey: idempotencyKey ?? null,
          items: {
            create: financials.computedItems,
          },
        },
        include: {
          items: true,
          customer: true,
          store: { select: { id: true, name: true, platform: true } },
        },
      });

      await this.auditService.record(
        {
          actorUserId,
          merchantId,
          action: 'ORDER_CREATED',
          entityType: 'Order',
          entityId: order.id,
          ipAddress: params.ipAddress,
          userAgent: params.userAgent,
          metadata: { orderNumber: order.orderNumber, totalAmount: order.totalAmount.toString() },
        },
        tx,
      );

      return order;
    });
  }

  async listOrders(query: ListOrdersQueryDto) {
    const tenant = requireTenantContext();
    const skip = (query.page - 1) * query.limit;

    const where: Prisma.OrderWhereInput = {
      merchantId: tenant.merchantId,
      ...(query.storeId ? { storeId: query.storeId } : {}),
      ...(query.status ? { status: query.status } : {}),
      ...(query.paymentMethod ? { paymentMethod: query.paymentMethod } : {}),
      ...(query.dateFrom || query.dateTo
        ? {
            createdAt: {
              ...(query.dateFrom ? { gte: new Date(query.dateFrom) } : {}),
              ...(query.dateTo ? { lte: new Date(query.dateTo) } : {}),
            },
          }
        : {}),
      ...(query.search
        ? {
            OR: [
              { orderNumber: { contains: query.search.trim(), mode: 'insensitive' } },
              { customer: { name: { contains: query.search.trim(), mode: 'insensitive' } } },
              { customer: { phone: { contains: query.search.trim(), mode: 'insensitive' } } },
            ],
          }
        : {}),
    };

    const [items, total] = await Promise.all([
      this.prisma.order.findMany({
        where,
        skip,
        take: query.limit,
        orderBy: { createdAt: 'desc' },
        include: {
          customer: true,
          store: { select: { id: true, name: true, platform: true } },
        },
      }),
      this.prisma.order.count({ where }),
    ]);

    return {
      items,
      total,
      page: query.page,
      limit: query.limit,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    };
  }

  async getOrder(orderId: string) {
    const tenant = requireTenantContext();
    const order = await this.prisma.order.findFirst({
      where: { id: orderId, merchantId: tenant.merchantId },
      include: {
        items: true,
        customer: true,
        store: { select: { id: true, name: true, platform: true } },
      },
    });
    if (!order) {
      throw new NotFoundException('Order not found');
    }
    return order;
  }

  async updateOrder(
    orderId: string,
    dto: UpdateOrderDto,
    meta: { ipAddress?: string; userAgent?: string },
  ) {
    const tenant = requireTenantContext();
    const order = await this.prisma.order.findFirst({
      where: { id: orderId, merchantId: tenant.merchantId },
    });
    if (!order) {
      throw new NotFoundException('Order not found');
    }
    if (NON_EDITABLE_STATUSES.has(order.status)) {
      throw new BadRequestException(`Orders in status ${order.status} cannot be modified`);
    }

    const subtotal = new Decimal(order.subtotal.toString());
    const shippingAmount = dto.shippingAmount
      ? parseNonNegativeDecimal(dto.shippingAmount, 'shippingAmount')
      : new Decimal(order.shippingAmount.toString());
    const discountAmount = dto.discountAmount
      ? parseNonNegativeDecimal(dto.discountAmount, 'discountAmount')
      : new Decimal(order.discountAmount.toString());
    const taxAmount = dto.taxAmount
      ? parseNonNegativeDecimal(dto.taxAmount, 'taxAmount')
      : new Decimal(order.taxAmount.toString());

    const totalAmount = subtotal.plus(shippingAmount).minus(discountAmount).plus(taxAmount);
    if (totalAmount.isNegative()) {
      throw new BadRequestException('Order totalAmount cannot be negative');
    }

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.order.update({
        where: { id: order.id },
        data: {
          paymentMethod: dto.paymentMethod,
          paymentStatus: dto.paymentStatus,
          shippingAmount: shippingAmount.toFixed(2),
          discountAmount: discountAmount.toFixed(2),
          taxAmount: taxAmount.toFixed(2),
          totalAmount: totalAmount.toDecimalPlaces(2, Decimal.ROUND_HALF_UP).toFixed(2),
          customerNotes: dto.customerNotes?.trim(),
        },
        include: {
          items: true,
          customer: true,
          store: { select: { id: true, name: true, platform: true } },
        },
      });

      await this.auditService.record(
        {
          actorUserId: tenant.userId,
          merchantId: tenant.merchantId,
          action: 'ORDER_UPDATED',
          entityType: 'Order',
          entityId: order.id,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
        },
        tx,
      );

      return updated;
    });
  }

  async updateOrderStatus(
    orderId: string,
    dto: UpdateOrderStatusDto,
    meta: { ipAddress?: string; userAgent?: string },
  ) {
    const tenant = requireTenantContext();
    const order = await this.prisma.order.findFirst({
      where: { id: orderId, merchantId: tenant.merchantId },
    });
    if (!order) {
      throw new NotFoundException('Order not found');
    }

    const allowed = ALLOWED_ORDER_TRANSITIONS[order.status];
    if (!allowed.includes(dto.status)) {
      throw new BadRequestException(
        `Invalid order status transition from ${order.status} to ${dto.status}`,
      );
    }

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.order.update({
        where: { id: order.id },
        data: { status: dto.status },
        include: {
          items: true,
          customer: true,
          store: { select: { id: true, name: true, platform: true } },
        },
      });

      await this.auditService.record(
        {
          actorUserId: tenant.userId,
          merchantId: tenant.merchantId,
          action: 'ORDER_STATUS_UPDATED',
          entityType: 'Order',
          entityId: order.id,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
          metadata: { previousStatus: order.status, newStatus: dto.status },
        },
        tx,
      );

      return updated;
    });
  }

  async cancelOrder(
    orderId: string,
    dto: CancelOrderDto,
    meta: { ipAddress?: string; userAgent?: string },
  ) {
    const tenant = requireTenantContext();
    const order = await this.prisma.order.findFirst({
      where: { id: orderId, merchantId: tenant.merchantId },
    });
    if (!order) {
      throw new NotFoundException('Order not found');
    }

    if (order.status === OrderStatus.CANCELLED) {
      throw new BadRequestException('Order is already cancelled');
    }

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.order.update({
        where: { id: order.id },
        data: {
          status: OrderStatus.CANCELLED,
          cancellationReason: dto.reason.trim(),
          cancelledAt: new Date(),
        },
        include: {
          items: true,
          customer: true,
          store: { select: { id: true, name: true, platform: true } },
        },
      });

      await this.auditService.record(
        {
          actorUserId: tenant.userId,
          merchantId: tenant.merchantId,
          action: 'ORDER_CANCELLED',
          entityType: 'Order',
          entityId: order.id,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
          metadata: { reason: dto.reason.trim() },
        },
        tx,
      );

      return updated;
    });
  }
}
