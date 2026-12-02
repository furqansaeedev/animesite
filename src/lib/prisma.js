import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis;
const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "::1"]);

// Require TLS for remote databases even when the URL omits sslmode.
function withTls(url) {
  try {
    const parsed = new URL(url);
    if (!LOCAL_HOSTS.has(parsed.hostname) && !parsed.searchParams.has("sslmode")) {
      parsed.searchParams.set("sslmode", "require");
    }
    return parsed.toString();
  } catch {
    return url;
  }
}

export function getPrisma() {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is not configured.");
  }

  if (!globalForPrisma.__aimePrisma) {
    globalForPrisma.__aimePrisma = new PrismaClient({
      datasources: { db: { url: withTls(process.env.DATABASE_URL) } },
      log:
        process.env.NODE_ENV === "development"
          ? ["warn", "error"]
          : ["error"],
    });
  }

  return globalForPrisma.__aimePrisma;
}
