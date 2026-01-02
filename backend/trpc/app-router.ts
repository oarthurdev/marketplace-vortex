import { createTRPCRouter } from './create-context';
import { authRouter } from './routes/auth';
import { servicesRouter } from './routes/services';
import { requestsRouter } from './routes/requests';

export const appRouter = createTRPCRouter({
  auth: authRouter,
  services: servicesRouter,
  requests: requestsRouter,
});

export type AppRouter = typeof appRouter;
