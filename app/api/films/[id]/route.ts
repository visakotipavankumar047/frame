import { hasTmdbCredentials, tmdbFetch, toFilmDetail, type TmdbDetailMovie, type TmdbMovie } from "@/lib/tmdb";
import { parseRegion } from "@/lib/region";

const cacheHeaders = { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" };

function detectRegion(request: Request): string {
  const geo = parseRegion(request.headers.get("cf-ipcountry") ?? request.headers.get("x-vercel-ip-country"));
  const acceptLang = request.headers.get("accept-language") ?? "";
  const match = acceptLang.match(/[a-z]{2}-([A-Z]{2})/);
  return geo || parseRegion(match?.[1]) || "US";
}

async function resolveMovieId(slug: string): Promise<number | null> {
  if (/^\d+$/.test(slug)) return Number(slug);

  const trailing = slug.match(/-(\d+)$/);
  if (trailing?.[1]) return Number(trailing[1]);

  const leading = slug.match(/^(\d+)-/);
  if (leading?.[1]) return Number(leading[1]);

  const titleQuery = slug.replace(/-/g, " ").trim();
  if (!titleQuery) return null;

  const search = await tmdbFetch<{ results?: TmdbMovie[] }>(
    `/search/movie?query=${encodeURIComponent(titleQuery)}&include_adult=false&page=1`,
  );
  return search.results?.[0]?.id ?? null;
}

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!hasTmdbCredentials()) {
    return Response.json({ error: "TMDB API key is not configured." }, { status: 503 });
  }

  const { id } = await params;
  const selectedRegion = parseRegion(new URL(request.url).searchParams.get("region"));
  const region = selectedRegion || detectRegion(request);

  try {
    const movieId = await resolveMovieId(decodeURIComponent(id));
    if (!movieId || !Number.isInteger(movieId) || movieId <= 0) {
      return Response.json({ error: "Film not found." }, { status: 404 });
    }

    const raw = await tmdbFetch<TmdbDetailMovie>(
      `/movie/${movieId}?append_to_response=credits,watch/providers,release_dates`,
    );
    const film = toFilmDetail(raw, region);
    if (!film) return Response.json({ error: "Film not found." }, { status: 404 });
    return Response.json({ film }, { headers: selectedRegion ? cacheHeaders : { "Cache-Control": "private, no-store" } });
  } catch {
    return Response.json({ error: "Couldn’t load film details." }, { status: 502 });
  }
}
