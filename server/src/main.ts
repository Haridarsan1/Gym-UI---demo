import { buildApp } from "@server/app";
import { loadConfig } from "@server/config/env";

const config = loadConfig();
const app = buildApp({ logger: true });

const stop = async () => {
  await app.close();
  process.exit(0);
};
process.on("SIGINT", stop);
process.on("SIGTERM", stop);

await app.listen({ port: config.port, host: "0.0.0.0" });
