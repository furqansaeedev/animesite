import { PrismaClient } from "@prisma/client";
import bcrypt from "bcrypt";
import { encode } from "../node_modules/next-auth/node_modules/@auth/core/jwt.js";

const prisma = new PrismaClient();
const BASE = "http://localhost:3000";
const UA = "Mozilla/5.0 QA-AdminProbe";
const cookieJar = new Map();

function store(res) {
  for (const raw of res.headers.getSetCookie()) {
    const pair = raw.split(";")[0];
    const i = pair.indexOf("=");
    if (i > 0) cookieJar.set(pair.slice(0, i), pair.slice(i + 1));
  }
}
const header = () => [...cookieJar].map(([k, v]) => `${k}=${v}`).join("; ");

const email = "qa-adminprobe@example.com";
await prisma.user.deleteMany({ where: { email } });
const user = await prisma.user.create({
  data: {
    name: "qa_adminprobe",
    username: "qa_adminprobe",
    email,
    emailVerified: new Date(),
    passwordHash: await bcrypt.hash("QaProbe!123", 12),
  },
});

let res = await fetch(`${BASE}/api/auth/csrf`, { headers: { cookie: header(), "user-agent": UA } });
store(res);
const { csrfToken } = await res.json();
res = await fetch(`${BASE}/api/auth/callback/credentials`, {
  method: "POST",
  headers: { "content-type": "application/x-www-form-urlencoded", cookie: header(), "user-agent": UA },
  body: new URLSearchParams({ csrfToken, identifier: "qa_adminprobe", password: "QaProbe!123", callbackUrl: `${BASE}/` }),
  redirect: "manual",
});
store(res);
console.log("login:", res.status, res.headers.get("location"));

// Also test with a directly minted valid USER session token (no rate limits).
const minted = await encode({
  token: { id: user.id, sub: user.id, role: "USER", sv: user.sessionVersion, username: user.username },
  secret: process.env.AUTH_SECRET,
  salt: "authjs.session-token",
  maxAge: 3600,
});
cookieJar.set("authjs.session-token", minted);
console.log("using minted USER session");
const who = await fetch(`${BASE}/api/auth/session`, { headers: { cookie: header(), "user-agent": UA } });
console.log("session endpoint:", who.status, (await who.text()).slice(0, 160));

for (const path of ["/admin", "/admin/users"]) {
  const page = await fetch(BASE + path, {
    headers: { cookie: header(), "user-agent": UA, accept: "text/html" },
    redirect: "manual",
  });
  const body = await page.text();
  console.log(`\n${path}: status=${page.status} location=${page.headers.get("location")} x-nextjs-redirect=${page.headers.get("x-nextjs-redirect")} size=${body.length}`);
  console.log("title:", (body.match(/<title>([^<]*)<\/title>/) || [])[1]);
  console.log("has admin chrome:", body.includes("Admin") ? "yes" : "no");
  console.log("has login form:", body.includes('id="identifier"') ? "yes" : "no");
  console.log("snippet:", body.slice(0, 300).replace(/\s+/g, " "));
}

await prisma.user.deleteMany({ where: { id: user.id } });
await prisma.$disconnect();
