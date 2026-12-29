import { createDialect as createPostgres } from "emdash/db/postgres";

/** `postgres({ connectionString })` would write the password into the build output. */
export function createDialect(config: Parameters<typeof createPostgres>[0]) {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL is not set");
  return createPostgres({ ...config, connectionString });
}
