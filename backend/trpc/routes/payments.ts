import { TRPCError } from '@trpc/server';
import { eq } from 'drizzle-orm';
import * as z from 'zod';

import { db } from '../../db';
import { payments, serviceRequests, services } from '../../db/schema';
import { createTRPCRouter, protectedProcedure } from '../create-context';

export const paymentsRouter = createTRPCRouter({
  create: protectedProcedure
    .input(
      z.object({
        serviceRequestId: z.string().uuid(),
        paymentMethod: z.enum(['pix', 'credit_card', 'boleto']),
      })
    )
    .mutation(async ({ ctx, input }) => {
      if (ctx.user.role !== 'client') {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Only clients can create payments',
        });
      }

      const request = await db.query.serviceRequests.findFirst({
        where: eq(serviceRequests.id, input.serviceRequestId),
      });

      if (!request) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Service request not found',
        });
      }

      if (request.clientId !== ctx.user.userId) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Not authorized to create payment for this request',
        });
      }

      if (request.status !== 'accepted') {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Can only create payment for accepted requests',
        });
      }

      const service = await db.query.services.findFirst({
        where: eq(services.id, request.serviceId),
      });

      if (!service) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Service not found',
        });
      }

      const existingPayment = await db.query.payments.findFirst({
        where: eq(payments.serviceRequestId, input.serviceRequestId),
      });

      if (existingPayment) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Payment already exists for this request',
        });
      }

      const [payment] = await db
        .insert(payments)
        .values({
          serviceRequestId: input.serviceRequestId,
          amount: service.price,
          status: 'pending',
          paymentMethod: input.paymentMethod,
        })
        .returning();

      return payment;
    }),

  getByRequest: protectedProcedure
    .input(z.object({ serviceRequestId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const request = await db.query.serviceRequests.findFirst({
        where: eq(serviceRequests.id, input.serviceRequestId),
      });

      if (!request) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Service request not found',
        });
      }

      if (request.clientId !== ctx.user.userId && request.providerId !== ctx.user.userId) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Not authorized to view this payment',
        });
      }

      const payment = await db.query.payments.findFirst({
        where: eq(payments.serviceRequestId, input.serviceRequestId),
      });

      return payment;
    }),

  myPayments: protectedProcedure.query(async ({ ctx }) => {
    if (ctx.user.role === 'client') {
      const clientRequests = await db.query.serviceRequests.findMany({
        where: eq(serviceRequests.clientId, ctx.user.userId),
      });

      const requestIds = clientRequests.map((r) => r.id);

      if (requestIds.length === 0) return [];

      return await db.query.payments.findMany({
        where: (payments, { inArray }) => inArray(payments.serviceRequestId, requestIds),
      });
    } else if (ctx.user.role === 'provider') {
      const providerRequests = await db.query.serviceRequests.findMany({
        where: eq(serviceRequests.providerId, ctx.user.userId),
      });

      const requestIds = providerRequests.map((r) => r.id);

      if (requestIds.length === 0) return [];

      return await db.query.payments.findMany({
        where: (payments, { inArray }) => inArray(payments.serviceRequestId, requestIds),
      });
    }

    return [];
  }),

  updateStatus: protectedProcedure
    .input(
      z.object({
        id: z.string().uuid(),
        status: z.enum(['pending', 'paid', 'failed', 'refunded']),
        externalPaymentId: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const payment = await db.query.payments.findFirst({
        where: eq(payments.id, input.id),
      });

      if (!payment) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Payment not found',
        });
      }

      const [updated] = await db
        .update(payments)
        .set({
          status: input.status,
          externalPaymentId: input.externalPaymentId || payment.externalPaymentId,
          updatedAt: new Date(),
        })
        .where(eq(payments.id, input.id))
        .returning();

      if (input.status === 'paid') {
        await db
          .update(serviceRequests)
          .set({
            status: 'in_progress',
            updatedAt: new Date(),
          })
          .where(eq(serviceRequests.id, payment.serviceRequestId));
      }

      return updated;
    }),
});
