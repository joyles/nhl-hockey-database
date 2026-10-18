import "dotenv/config";
import { defineConfig, env } from "prisma/config";

// The CLI (migrate/studio) uses the direct, non-pooled connection - Neon's
// pooled connection string doesn't support the advisory locks Migrate needs.
// The app's runtime client (src/lib/prisma.ts) uses the pooled DATABASE_URL.
// Both come from `neon link` / `neon env pull`, which write DATABASE_URL and
// DATABASE_URL_UNPOOLED directly - no separate DIRECT_URL var needed.
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: env("DATABASE_URL_UNPOOLED"),
  },
});
