import type { Film } from "@/lib/films";
import { parseRegion } from "@/lib/region";
import { genreIds, hasTmdbCredentials, tmdbFetch, toFilm, toReleaseFilm, type TmdbMovie } from "@/lib/tmdb";

type TmdbList = { results?: TmdbMovie[]; page?: number; total_pages?: number };

const cacheHeaders = { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" };

function isoDateOffset(days: number) {
  return new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);
}

export async function GET(request: Request) {
  if (!hasTmdbCredentials()) {
    return Response.json({ error: "TMDB API key is not configured." }, { status: 503 });
  }

  const { searchParams } = new URL(request.url);
  const region = parseRegion(searchParams.get("region"));
  const idsParam = searchParams.get("ids");
  const query = searchParams.get("q")?.trim();
  const genre = searchParams.get("genre")?.trim();
  const lang = searchParams.get("lang")?.trim();
  const discoverMode = searchParams.get("discover") === "1";
  const sort = searchParams.get("sort")?.trim();
  const page = Math.max(1, Math.min(500, Number(searchParams.get("page")) || 1));

  try {
    if (idsParam) {
      const ids = idsParam
        .split(",")
        .map((part) => Number(part.trim()))
        .filter((id) => Number.isInteger(id) && id > 0)
        .slice(0, 40);
      const movies = await Promise.all(
        ids.map((id) => tmdbFetch<TmdbMovie>(`/movie/${id}`).catch(() => null)),
      );
      const films = movies.map((m) => (m ? toFilm(m) : null)).filter((f): f is Film => Boolean(f));
      return Response.json({ films }, { headers: cacheHeaders });
    }

    if (query) {
      const params = new URLSearchParams({ query, include_adult: "false", page: "1" });
      if (region) params.set("region", region);
      const data = await tmdbFetch<TmdbList>(`/search/movie?${params}`);
      const films = (data.results ?? []).map(toFilm).filter((f): f is Film => Boolean(f)).slice(0, 18);
      return Response.json({ films }, { headers: cacheHeaders });
    }

    if (discoverMode || genre || lang) {
      const baseParams = new URLSearchParams({
        sort_by: sort === "az" ? "title.asc" : "popularity.desc",
        include_adult: "false",
      });
      if (sort === "az") baseParams.set("vote_count.gte", "50");
      if (genre && genreIds[genre]) baseParams.set("with_genres", String(genreIds[genre]));
      if (lang) baseParams.set("with_original_language", lang);
      if (region) baseParams.set("region", region);

      const p1 = page * 2 - 1;
      const p2 = page * 2;
      const [d1, d2] = await Promise.all([
        tmdbFetch<TmdbList>(`/discover/movie?${baseParams.toString()}&page=${p1}`),
        tmdbFetch<TmdbList>(`/discover/movie?${baseParams.toString()}&page=${p2}`).catch(() => ({ results: [], total_pages: 0 })),
      ]);

      const seen = new Set<number>();
      const all = [...(d1.results ?? []), ...(d2.results ?? [])]
        .map(toFilm)
        .filter((f): f is Film => {
          if (!f || seen.has(f.id)) return false;
          seen.add(f.id);
          return true;
        });

      const totalTmdbPages = Math.min(500, d1.total_pages ?? p1);

      return Response.json(
        { films: all.slice(0, 40), page, totalPages: Math.ceil(totalTmdbPages / 2) },
        { headers: cacheHeaders },
      );
    }

    const from = isoDateOffset(-6);
    const to = isoDateOffset(0);
    const regionalPopular = new URLSearchParams({ region, sort_by: "popularity.desc", include_adult: "false", page: "1" });
    const popularRequest = tmdbFetch<TmdbList>(region ? `/discover/movie?${regionalPopular}` : "/movie/popular?page=1");
    const featuredRequest = region ? popularRequest : tmdbFetch<TmdbList>("/trending/movie/week?page=1");

    function releasesFor(types: string) {
      const params = new URLSearchParams({ with_release_type: types, sort_by: "popularity.desc", include_adult: "false" });
      const dateField = region ? "release_date" : "primary_release_date";
      params.set(`${dateField}.gte`, from);
      params.set(`${dateField}.lte`, to);
      if (region) params.set("region", region);
      return tmdbFetch<TmdbList>(`/discover/movie?${params}`);
    }

    const [featuredRaw, popularRaw, theaterRaw, ottRaw] = await Promise.all([
      featuredRequest,
      popularRequest,
      releasesFor("3|2"),
      releasesFor("4"),
    ]);

    const featured = (featuredRaw.results ?? []).map(toFilm).filter((f): f is Film => Boolean(f));
    const popular = (popularRaw.results ?? []).map(toFilm).filter((f): f is Film => Boolean(f));

    const seen = new Set<string>();
    const releases = [
      ...(theaterRaw.results ?? []).map((m) => toReleaseFilm(m, "Theater")),
      ...(ottRaw.results ?? []).map((m) => toReleaseFilm(m, "OTT")),
    ].filter((film): film is NonNullable<typeof film> => {
      if (!film) return false;
      const key = `${film.id}:${film.channel}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    }).slice(0, 16);

    const spotlights = featured.filter((f) => f.backdropUrl).slice(0, 5);

    return Response.json(
      {
        spotlights: spotlights.length ? spotlights : featured.slice(0, 5),
        releases,
        popular: featured.slice(0, 10),
        discover: popular.slice(0, 18),
      },
      { headers: cacheHeaders },
    );
  } catch {
    return Response.json({ error: "Couldn’t load films from TMDB." }, { status: 502 });
  }
}
