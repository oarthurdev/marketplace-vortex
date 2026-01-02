import { TRPCError } from '@trpc/server';
import { eq, desc } from 'drizzle-orm';
import * as z from 'zod';

import { db } from '../../db';
import { serviceRequests, services, users, providers } from '../../db/schema';
import { createTRPCRouter, protectedProcedure } from '../create-context';

export const requestsRouter = createTRPCRouter({
  myRequests: protectedProcedure.query(async ({ ctx }) => {
    const requests = await db
      .select({
        id: serviceRequests.id,
        status: serviceRequests.status,
        scheduledFor: serviceRequests.scheduledFor,
        notes: serviceRequests.notes,
        createdAt: serviceRequests.createdAt,
        serviceTitle: services.title,
        servicePrice: services.price,
        providerName: users.name,
        clientName: users.name,
      })
      .from(serviceRequests)
      .innerJoin(services, eq(serviceRequests.serviceId, services.id))
      .innerJoin(users, 
        ctx.user.role === 'provider' 
          ? eq(serviceRequests.clientId, users.id)
          : eq(serviceRequests.providerId, users.id)
      )
      .where(
        ctx.user.role === 'provider'
          ? eq(serviceRequests.providerId, ctx.user.userId)
          : eq(serviceRequests.clientId, ctx.user.userId)
      )
      .orderBy(desc(serviceRequests.createdAt));

    return requests;
  }),

  create: protectedProcedure
    .input(
      z.object({
        serviceId: z.string().uuid(),
        scheduledFor: z.date().optional(),
        notes: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      if (ctx.user.role !== 'client') {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Only clients can request services',
        });
      }

      const service = await db.query.services.findFirst({
        where: eq(services.id, input.serviceId),
      });

      if (!service) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Service not found',
        });
      }

      const provider = await db.query.providers.findFirst({
        where: eq(providers.id, service.providerId),
      });

      if (!provider) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Provider not found',
        });
      }

      const [request] = await db
        .insert(serviceRequests)
        .values({
          clientId: ctx.user.userId,
          providerId: provider.userId,
          serviceId: input.serviceId,
          scheduledFor: input.scheduledFor,
          notes: input.notes,
          status: 'pending',
        })
        .returning();

      return request;
    }),

  updateStatus: protectedProcedure
    .input(
      z.object({
        id: z.string().uuid(),
        status: z.enum(['pending', 'accepted', 'in_progress', 'completed', 'cancelled']),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const request = await db.query.serviceRequests.findFirst({
        where: eq(serviceRequests.id, input.id),
      });

      if (!request) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Request not found',
        });
      }

      if (ctx.user.role === 'provider' && request.providerId !== ctx.user.userId) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Not authorized to update this request',
        });
      }

      if (ctx.user.role === 'client' && request.clientId !== ctx.user.userId) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Not authorized to update this request',
        });
      }

      const [updated] = await db
        .update(serviceRequests)
        .set({ 
          status: input.status,
          updatedAt: new Date(),
        })
        .where(eq(serviceRequests.id, input.id))
        .returning();

      return updated;
    }),
});
