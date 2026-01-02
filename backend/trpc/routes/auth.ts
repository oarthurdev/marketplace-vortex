import { TRPCError } from '@trpc/server';
import { eq } from 'drizzle-orm';
import * as z from 'zod';

import { db } from '../../db';
import { users, providers } from '../../db/schema';
import { generateToken, hashPassword, verifyPassword } from '../../lib/auth';
import { createTRPCRouter, publicProcedure, protectedProcedure } from '../create-context';

export const authRouter = createTRPCRouter({
  register: publicProcedure
    .input(
      z.object({
        name: z.string().min(2),
        email: z.string().email(),
        password: z.string().min(6),
        role: z.enum(['client', 'provider']),
      })
    )
    .mutation(async ({ input }) => {
      const existing = await db.query.users.findFirst({
        where: eq(users.email, input.email),
      });

      if (existing) {
        throw new TRPCError({
          code: 'CONFLICT',
          message: 'Email already registered',
        });
      }

      const passwordHash = await hashPassword(input.password);

      const [user] = await db
        .insert(users)
        .values({
          name: input.name,
          email: input.email,
          passwordHash,
          role: input.role,
        })
        .returning();

      if (input.role === 'provider') {
        await db.insert(providers).values({
          userId: user.id,
          description: '',
          categories: '',
          location: '',
        });
      }

      const token = generateToken({
        userId: user.id,
        email: user.email,
        role: user.role,
      });

      return {
        token,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
        },
      };
    }),

  login: publicProcedure
    .input(
      z.object({
        email: z.string().email(),
        password: z.string(),
      })
    )
    .mutation(async ({ input }) => {
      const user = await db.query.users.findFirst({
        where: eq(users.email, input.email),
      });

      if (!user) {
        throw new TRPCError({
          code: 'UNAUTHORIZED',
          message: 'Invalid credentials',
        });
      }

      const validPassword = await verifyPassword(input.password, user.passwordHash);

      if (!validPassword) {
        throw new TRPCError({
          code: 'UNAUTHORIZED',
          message: 'Invalid credentials',
        });
      }

      const token = generateToken({
        userId: user.id,
        email: user.email,
        role: user.role,
      });

      return {
        token,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
        },
      };
    }),

  me: protectedProcedure.query(async ({ ctx }) => {
    const user = await db.query.users.findFirst({
      where: eq(users.id, ctx.user.userId),
    });

    if (!user) {
      throw new TRPCError({
        code: 'NOT_FOUND',
        message: 'User not found',
      });
    }

    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    };
  }),

  updateProfile: protectedProcedure
    .input(
      z.object({
        name: z.string().min(2).optional(),
        description: z.string().optional(),
        categories: z.string().optional(),
        location: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      if (input.name) {
        await db
          .update(users)
          .set({ name: input.name })
          .where(eq(users.id, ctx.user.userId));
      }

      if (ctx.user.role === 'provider' && (input.description || input.categories || input.location)) {
        const provider = await db.query.providers.findFirst({
          where: eq(providers.userId, ctx.user.userId),
        });

        if (provider) {
          await db
            .update(providers)
            .set({
              description: input.description !== undefined ? input.description : provider.description,
              categories: input.categories !== undefined ? input.categories : provider.categories,
              location: input.location !== undefined ? input.location : provider.location,
            })
            .where(eq(providers.id, provider.id));
        }
      }

      return { success: true };
    }),

  getProviderProfile: protectedProcedure.query(async ({ ctx }) => {
    if (ctx.user.role !== 'provider') {
      throw new TRPCError({
        code: 'FORBIDDEN',
        message: 'Only providers can view provider profile',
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

    return provider;
  }),
});
