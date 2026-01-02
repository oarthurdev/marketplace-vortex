import { TRPCError } from '@trpc/server';
import { eq, desc, sql } from 'drizzle-orm';
import * as z from 'zod';

import { db } from '../../db';
import { users, providers, services, serviceRequests, payments, reviews } from '../../db/schema';
import { createTRPCRouter, protectedProcedure } from '../create-context';

const adminProcedure = protectedProcedure.use(({ ctx, next }) => {
  if (ctx.user.role !== 'admin') {
    throw new TRPCError({
      code: 'FORBIDDEN',
      message: 'Admin access required',
    });
  }
  return next({ ctx });
});

export const adminRouter = createTRPCRouter({
  getStats: adminProcedure.query(async () => {
    const totalUsers = await db.select({ count: sql<number>`COUNT(*)` }).from(users);
    const totalProviders = await db.select({ count: sql<number>`COUNT(*)` }).from(providers);
    const totalServices = await db.select({ count: sql<number>`COUNT(*)` }).from(services);
    const totalRequests = await db.select({ count: sql<number>`COUNT(*)` }).from(serviceRequests);
    const totalPayments = await db.select({ count: sql<number>`COUNT(*)` }).from(payments);
    const totalReviews = await db.select({ count: sql<number>`COUNT(*)` }).from(reviews);

    return {
      totalUsers: totalUsers[0]?.count || 0,
      totalProviders: totalProviders[0]?.count || 0,
      totalServices: totalServices[0]?.count || 0,
      totalRequests: totalRequests[0]?.count || 0,
      totalPayments: totalPayments[0]?.count || 0,
      totalReviews: totalReviews[0]?.count || 0,
    };
  }),

  listUsers: adminProcedure
    .input(
      z.object({
        role: z.enum(['client', 'provider', 'admin']).optional(),
        limit: z.number().min(1).max(100).default(20),
        offset: z.number().min(0).default(0),
      })
    )
    .query(async ({ input }) => {
      let query = db
        .select({
          id: users.id,
          name: users.name,
          email: users.email,
          role: users.role,
          createdAt: users.createdAt,
        })
        .from(users)
        .orderBy(desc(users.createdAt))
        .limit(input.limit)
        .offset(input.offset)
        .$dynamic();

      if (input.role) {
        query = query.where(eq(users.role, input.role));
      }

      return await query;
    }),

  updateUserRole: adminProcedure
    .input(
      z.object({
        userId: z.string().uuid(),
        role: z.enum(['client', 'provider', 'admin']),
      })
    )
    .mutation(async ({ input }) => {
      const user = await db.query.users.findFirst({
        where: eq(users.id, input.userId),
      });

      if (!user) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'User not found',
        });
      }

      if (input.role === 'provider' && user.role !== 'provider') {
        const existingProvider = await db.query.providers.findFirst({
          where: eq(providers.userId, input.userId),
        });

        if (!existingProvider) {
          await db.insert(providers).values({
            userId: input.userId,
            description: '',
            categories: '',
            location: '',
          });
        }
      }

      await db
        .update(users)
        .set({ role: input.role })
        .where(eq(users.id, input.userId));

      return { success: true };
    }),

  deleteUser: adminProcedure
    .input(z.object({ userId: z.string().uuid() }))
    .mutation(async ({ input }) => {
      const user = await db.query.users.findFirst({
        where: eq(users.id, input.userId),
      });

      if (!user) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'User not found',
        });
      }

      await db.delete(users).where(eq(users.id, input.userId));

      return { success: true };
    }),
});
