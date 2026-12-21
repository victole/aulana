import postgres from "postgres";

// Reuse the connection across dev reloads and Fluid Compute invocations.
const g = globalThis as unknown as { sql?: postgres.Sql };
export const sql = (g.sql ??= postgres(process.env.DATABASE_URL!, {
  prepare: false, // pooler-compatible (Neon/pgbouncer)
  max: 5,
}));
