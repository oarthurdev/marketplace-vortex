import { createTRPCRouter } from './create-context';
import { authRouter } from './routes/auth';
import { servicesRouter } from './routes/services';
import { requestsRouter } from './routes/requests';
import { reviewsRouter } from './routes/reviews';
import { paymentsRouter } from './routes/payments';
import { adminRouter } from './routes/admin';

export const appRouter = createTRPCRouter({
  auth: authRouter,
  services: servicesRouter,
  requests: requestsRouter,
  reviews: reviewsRouter,
  payments: paymentsRouter,
  admin: adminRouter,
});

export type AppRouter = typeof appRouter;
