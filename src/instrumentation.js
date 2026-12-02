const ALWAYS_REQUIRED = {
  DATABASE_URL: "PostgreSQL connection string",
  AUTH_SECRET: "session signing secret",
};

const PRODUCTION_REQUIRED = {
  APP_URL: "public app URL",
  AUTH_URL: "Auth.js base URL",
  ARCJET_KEY: "Arcjet actor key",
  BREVO_SMTP_HOST: "SMTP host",
  BREVO_SMTP_USER: "SMTP user",
  BREVO_SMTP_KEY: "SMTP key",
};

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "::1"]);

function isLocalhost(value) {
  try {
    return LOCAL_HOSTS.has(new URL(value).hostname);
  } catch {
    return false;
  }
}

export function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;

  const production = process.env.NODE_ENV === "production";
  const problems = [];

  for (const [name, label] of Object.entries(ALWAYS_REQUIRED)) {
    if (!process.env[name]?.trim()) {
      problems.push(`${name} (${label}) is missing`);
    }
  }

  const authSecret = process.env.AUTH_SECRET?.trim();
  if (authSecret && authSecret.length < 32) {
    problems.push("AUTH_SECRET must be at least 32 characters");
  }

  if (production) {
    for (const [name, label] of Object.entries(PRODUCTION_REQUIRED)) {
      if (!process.env[name]?.trim()) {
        problems.push(`${name} (${label}) is missing`);
      }
    }

    for (const name of ["APP_URL", "AUTH_URL"]) {
      const value = process.env[name]?.trim();
      if (value && !value.startsWith("https://") && !isLocalhost(value)) {
        problems.push(`${name} must use https:// in production`);
      }
    }

    const arcjetKey = process.env.ARCJET_KEY?.trim();
    if (arcjetKey && !arcjetKey.startsWith("ajkey_")) {
      problems.push("ARCJET_KEY must be an Arcjet actor key (ajkey_...)");
    }

    if (process.env.ARCJET_MODE !== "LIVE") {
      console.warn(
        "[env] ARCJET_MODE is not LIVE; rate limits and bot protection run in DRY_RUN and will not block requests.",
      );
    }
  }

  if (problems.length) {
    console.error(
      `Refusing to start with an incomplete environment:\n- ${problems.join("\n- ")}`,
    );
    // Turbopack also compiles this hook for the Edge runtime; a bare
    // `process.exit` reference trips its static Edge-runtime check. Going
    // through globalThis keeps the check quiet while still exiting in Node.
    globalThis.process.exit(1);
  }
}
