import { TRPCError } from '@trpc/server';
import { eq, desc, and, sql } from 'drizzle-orm';
import * as z from 'zod';

import { db } from '../../db';
import { reviews, users, serviceRequests } from '../../db/schema';
import { createTRPCRouter, protectedProcedure, publicProcedure } from '../create-context';

export const reviewsRouter = createTRPCRouter({
  getByProvider: publicProcedure
    .input(z.object({ providerId: z.string().uuid() }))
    .query(async ({ input }) => {
      const providerReviews = await db
        .select({
          id: reviews.id,
          rating: reviews.rating,
          comment: reviews.comment,
          createdAt: reviews.createdAt,
          clientName: users.name,
        })
        .from(reviews)
        .innerJoin(users, eq(reviews.clientId, users.id))
        .where(eq(reviews.providerId, input.providerId))
        .orderBy(desc(reviews.createdAt));

      const stats = await db
        .select({
          avgRating: sql<number>`COALESCE(AVG(${reviews.rating}), 0)`,
          totalReviews: sql<number>`COUNT(${reviews.id})`,
        })
        .from(reviews)
        .where(eq(reviews.providerId, input.providerId));

      return {
        reviews: providerReviews,
        avgRating: stats[0]?.avgRating || 0,
        totalReviews: stats[0]?.totalReviews || 0,
      };
    }),

  create: protectedProcedure
    .input(
      z.object({
        providerId: z.string().uuid(),
        serviceRequestId: z.string().uuid().optional(),
        rating: z.number().min(1).max(5),
        comment: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      if (ctx.user.role !== 'client') {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Only clients can leave reviews',
        });
      }

      if (input.serviceRequestId) {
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
            message: 'You can only review services you requested',
          });
        }

        if (request.status !== 'completed') {
          throw new TRPCError({
            code: 'BAD_REQUEST',
            message: 'You can only review completed services',
          });
        }

        const existingReview = await db.query.reviews.findFirst({
          where: and(
            eq(reviews.clientId, ctx.user.userId),
            eq(reviews.serviceRequestId, input.serviceRequestId)
          ),
        });

        if (existingReview) {
          throw new TRPCError({
            code: 'BAD_REQUEST',
            message: 'You have already reviewed this service',
          });
        }
      }

      const [review] = await db
        .insert(reviews)
        .values({
          clientId: ctx.user.userId,
          providerId: input.providerId,
          serviceRequestId: input.serviceRequestId || null,
          rating: input.rating,
          comment: input.comment || null,
        })
        .returning();

      return review;
    }),

  myReviews: protectedProcedure.query(async ({ ctx }) => {
    if (ctx.user.role !== 'provider') {
      throw new TRPCError({
        code: 'FORBIDDEN',
        message: 'Only providers can view their reviews',
      });
    }

    return await db
      .select({
        id: reviews.id,
        rating: reviews.rating,
        comment: reviews.comment,
        createdAt: reviews.createdAt,
        clientName: users.name,
      })
      .from(reviews)
      .innerJoin(users, eq(reviews.clientId, users.id))
      .where(eq(reviews.providerId, ctx.user.userId))
      .orderBy(desc(reviews.createdAt));
  }),
});
