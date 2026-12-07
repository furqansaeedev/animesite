import { readFile } from "node:fs/promises";
import { join } from "node:path";

const TYPES = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};
const SEGMENT = /^[A-Za-z0-9._-]+$/;

export async function GET(_request, { params }) {
  const { path } = await params;
  if (!Array.isArray(path) || path.length < 2) {
    return new Response("Not found", { status: 404 });
  }
  if (
    path.some(
      (segment) =>
        segment === "." || segment === ".." || !SEGMENT.test(segment),
    )
  ) {
    return new Response("Not found", { status: 404 });
  }

  const extension = path.at(-1).split(".").pop()?.toLowerCase();
  if (!extension || !TYPES[extension]) {
    return new Response("Not found", { status: 404 });
  }

  try {
    const file = await readFile(
      join(process.cwd(), "uploads", "catalog", ...path),
    );
    return new Response(file, {
      headers: {
        "Content-Type": TYPES[extension],
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
