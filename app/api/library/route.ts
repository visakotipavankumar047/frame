import { auth } from "@clerk/nextjs/server";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { opinionLimit, type FilmEntry, type Library } from "@/lib/films";

type EntryRow = Omit<FilmEntry, "saved"> & { saved: number };

const headers = { "Cache-Control": "private, no-store" };

function json(data: Library | FilmEntry | { error: string }, status = 200) {
  return Response.json(data, { status, headers });
}

export async function GET() {
  const { userId } = await auth();
  if (!userId) return json({ signedIn: false, entries: [] });

  const { env } = await getCloudflareContext({ async: true });
  const { results } = await env.DB.prepare(
    "SELECT film_id AS filmId, saved, rating, opinion FROM film_library WHERE user_id = ? AND (saved = 1 OR rating IS NOT NULL)",
  ).bind(userId).all<EntryRow>();
  return json({ signedIn: true, entries: results.map((entry) => ({ ...entry, saved: Boolean(entry.saved) })) });
}

export async function PUT(request: Request) {
  const { userId } = await auth();
  if (!userId) return json({ error: "Log in to use your film library." }, 401);
  if (request.headers.get("content-type")?.split(";")[0] !== "application/json") {
    return json({ error: "Expected a JSON request." }, 415);
  }

  const body: unknown = await request.json().catch(() => null);
  if (
    !body ||
    typeof body !== "object" ||
    !("filmId" in body) ||
    typeof body.filmId !== "number" ||
    !Number.isInteger(body.filmId) ||
    body.filmId <= 0
  ) {
    return json({ error: "Invalid film ID." }, 400);
  }

  const filmId = Number(body.filmId);
  const { env } = await getCloudflareContext({ async: true });
  let row: EntryRow | null;
  if ("saved" in body && typeof body.saved === "boolean" && !("rating" in body) && !("opinion" in body)) {
    row = await env.DB.prepare(
      `INSERT INTO film_library (user_id, film_id, saved) VALUES (?, ?, ?)
       ON CONFLICT (user_id, film_id) DO UPDATE SET saved = excluded.saved
       RETURNING film_id AS filmId, saved, rating, opinion`,
    ).bind(userId, filmId, Number(body.saved)).first<EntryRow>();
  } else if (
    !("saved" in body) && "rating" in body && typeof body.rating === "number" &&
    Number.isInteger(body.rating) && body.rating >= 1 && body.rating <= 5 &&
    "opinion" in body && typeof body.opinion === "string" && body.opinion.length <= opinionLimit
  ) {
    row = await env.DB.prepare(
      `INSERT INTO film_library (user_id, film_id, rating, opinion) VALUES (?, ?, ?, ?)
       ON CONFLICT (user_id, film_id) DO UPDATE SET rating = excluded.rating, opinion = excluded.opinion
       RETURNING film_id AS filmId, saved, rating, opinion`,
    ).bind(userId, filmId, body.rating, body.opinion.trim()).first<EntryRow>();
  } else {
    return json({ error: "Choose a rating from 1 to 5 and keep your opinion within 1,000 characters." }, 400);
  }
  if (!row) return json({ error: "Your change could not be saved." }, 500);
  return json({ ...row, saved: Boolean(row.saved) });
}
