import { TRPCError } from '@trpc/server';
import { eq, desc, sql } from 'drizzle-orm';
import * as z from 'zod';

import { db } from '../../db';
import { services, providers, users } from '../../db/schema';
import { createTRPCRouter, publicProcedure, protectedProcedure } from '../create-context';

export const servicesRouter = createTRPCRouter({
  list: publicProcedure
    .input(
      z.object({
        category: z.string().optional(),
        search: z.string().optional(),
      })
    )
    .query(async ({ input }) => {
      let query = db
        .select({
          id: services.id,
          title: services.title,
          description: services.description,
          price: services.price,
          duration: services.duration,
          category: services.category,
          providerId: services.providerId,
          providerName: users.name,
          providerDescription: providers.description,
        })
        .from(services)
        .innerJoin(providers, eq(services.providerId, providers.id))
        .innerJoin(users, eq(providers.userId, users.id))
        .orderBy(desc(services.createdAt))
        .$dynamic();

      if (input.category) {
        query = query.where(eq(services.category, input.category));
      }

      if (input.search) {
        query = query.where(
          sql`${services.title} ILIKE ${'%' + input.search + '%'} OR ${services.description} ILIKE ${'%' + input.search + '%'}`
        );
      }

      return await query;
    }),

  myServices: protectedProcedure.query(async ({ ctx }) => {
    if (ctx.user.role !== 'provider') {
      throw new TRPCError({
        code: 'FORBIDDEN',
        message: 'Only providers can view their services',
      });
    }

    const provider = await db.query.providers.findFirst({
      where: eq(providers.userId, ctx.user.userId),
    });

    if (!provider) {
      throw new TRPCError({
        code: 'NOT_FOUND',
        message: 'Provider profile not found',
      });
    }

    return await db.query.services.findMany({
      where: eq(services.providerId, provider.id),
      orderBy: [desc(services.createdAt)],
    });
  }),

  create: protectedProcedure
    .input(
      z.object({
        title: z.string().min(3),
        description: z.string().min(10),
        price: z.string(),
        duration: z.string().optional(),
        category: z.string(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      if (ctx.user.role !== 'provider') {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Only providers can create services',
        });
      }

      const provider = await db.query.providers.findFirst({
        where: eq(providers.userId, ctx.user.userId),
      });

      if (!provider) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Provider profile not found',
        });
      }

      const [service] = await db
        .insert(services)
        .values({
          providerId: provider.id,
          title: input.title,
          description: input.description,
          price: input.price,
          duration: input.duration,
          category: input.category,
        })
        .returning();

      return service;
    }),

  delete: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      if (ctx.user.role !== 'provider') {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Only providers can delete services',
        });
      }

      const provider = await db.query.providers.findFirst({
        where: eq(providers.userId, ctx.user.userId),
      });

      if (!provider) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Provider profile not found',
        });
      }

      await db
        .delete(services)
        .where(eq(services.id, input.id));

      return { success: true };
    }),
});
