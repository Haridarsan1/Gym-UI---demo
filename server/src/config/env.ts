/** The server's settings, read once from the environment. A missing or malformed value stops the server at start with a message that names it. */
export interface Config {
  port: number;
  /** The database role the server runs as (`ember_app`): row-level security applies to it. */
  databaseUrl: string;
  /** The role that owns the tables (`ember_owner`): migrations, and pg-boss's own schema. Never used for requests. */
  adminDatabaseUrl: string;
}

const need = (env: NodeJS.ProcessEnv, name: string): string => {
  const v = env[name]?.trim();
  if (!v) throw new Error(`${name} is not set. Copy server/.env.example and export its values.`);
  return v;
};

const postgresUrl = (name: string, v: string): string => {
  if (!/^postgres(ql)?:\/\//.test(v)) throw new Error(`${name} must be a postgres:// URL.`);
  return v;
};

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const port = Number(env.PORT ?? "8787");
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("PORT must be a whole number from 1 to 65535.");
  return {
    port,
    databaseUrl: postgresUrl("DATABASE_URL", need(env, "DATABASE_URL")),
    adminDatabaseUrl: postgresUrl("ADMIN_DATABASE_URL", need(env, "ADMIN_DATABASE_URL")),
  };
}
