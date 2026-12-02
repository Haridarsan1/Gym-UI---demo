import Fastify, { type FastifyInstance } from "fastify";

/** The HTTP app, built without listening so a test can call it with `app.inject`. Routes are added here as slices move to the server. */
export function buildApp(opts: { logger?: boolean } = {}): FastifyInstance {
  const app = Fastify({ logger: opts.logger ?? false });

  // Liveness only: the process is up. It does not touch the database, so a database outage does not restart the container.
  app.get("/healthz", async () => ({ status: "ok" }));

  return app;
}
