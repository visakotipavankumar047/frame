import { formatReleaseMonth, type CastMember, type CrewMember, type Film, type FilmDetail, type OttProvider, type RegionAvailability, type ReleaseChannel, type ReleaseFilm } from "./films";

export type TmdbMovie = {
  id: number;
  title?: string;
  release_date?: string;
  original_language?: string;
  poster_path?: string | null;
  backdrop_path?: string | null;
  overview?: string;
  genre_ids?: number[];
  genres?: { id: number; name: string }[];
  runtime?: number | null;
};

const tmdbBase = "https://api.themoviedb.org/3";
const posterBase = "https://image.tmdb.org/t/p/w500";
const backdropBase = "https://image.tmdb.org/t/p/w1280";
const profileBase = "https://image.tmdb.org/t/p/w185";
const logoBase = "https://image.tmdb.org/t/p/w92";

export type TmdbCredits = {
  cast?: { id: number; name?: string; character?: string; profile_path?: string | null; order?: number }[];
  crew?: { id: number; name?: string; job?: string; department?: string; profile_path?: string | null }[];
};

type TmdbProviderItem = { provider_id: number; provider_name?: string; logo_path?: string | null };

type TmdbWatchProviders = {
  results?: Record<string, {
    flatrate?: TmdbProviderItem[];
    rent?: TmdbProviderItem[];
    buy?: TmdbProviderItem[];
  }>;
};

type TmdbReleaseDates = {
  results?: {
    iso_3166_1?: string;
    release_dates?: { release_date?: string; type?: number }[];
  }[];
};

export type TmdbDetailMovie = TmdbMovie & {
  tagline?: string;
  vote_average?: number;
  credits?: TmdbCredits;
  "watch/providers"?: TmdbWatchProviders;
  release_dates?: TmdbReleaseDates;
};

const genreNames: Record<number, string> = {
  28: "Action",
  12: "Adventure",
  16: "Animation",
  35: "Comedy",
  80: "Crime",
  99: "Documentary",
  18: "Drama",
  10751: "Family",
  14: "Fantasy",
  36: "History",
  27: "Horror",
  10402: "Music",
  9648: "Mystery",
  10749: "Romance",
  878: "Science Fiction",
  53: "Thriller",
  10752: "War",
  37: "Western",
};

export const genreIds: Record<string, number> = Object.fromEntries(
  Object.entries(genreNames).map(([id, name]) => [name, Number(id)]),
);

export function hasTmdbCredentials() {
  return Boolean(process.env.TMDB_API_READ_TOKEN || process.env.TMDB_API_KEY);
}

export async function tmdbFetch<T>(path: string): Promise<T> {
  const token = process.env.TMDB_API_READ_TOKEN;
  const apiKey = process.env.TMDB_API_KEY;
  if (!token && !apiKey) throw new Error("TMDB credentials missing");

  const url = new URL(`${tmdbBase}${path}`);
  const headers: Record<string, string> = { Accept: "application/json" };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  } else if (apiKey) {
    url.searchParams.set("api_key", apiKey);
  }

  const response = await fetch(url, { headers });
  if (!response.ok) throw new Error(`TMDB error ${response.status}`);
  return (await response.json()) as T;
}

export function toFilm(item: TmdbMovie): Film | null {
  if (!item.id || !item.title || !item.poster_path) return null;
  const genres = item.genres?.map((g) => g.name)
    ?? item.genre_ids?.map((id) => genreNames[id]).filter(Boolean)
    ?? [];
  return {
    id: item.id,
    title: item.title,
    year: item.release_date?.slice(0, 4) || "—",
    runtime: item.runtime ?? null,
    genres: genres.length ? genres : ["Feature"],
    language: item.original_language,
    overview: item.overview || "Synopsis unavailable.",
    posterUrl: `${posterBase}${item.poster_path}`,
    backdropUrl: item.backdrop_path ? `${backdropBase}${item.backdrop_path}` : undefined,
  };
}

export function toReleaseFilm(item: TmdbMovie, channel: ReleaseChannel): ReleaseFilm | null {
  const base = toFilm(item);
  if (!base) return null;
  return {
    ...base,
    releaseDate: item.release_date || "",
    channel,
  };
}

function buildAvailability(item: TmdbDetailMovie, region: string): RegionAvailability {
  const today = new Date().toISOString().slice(0, 10);
  const regionalReleases = item.release_dates?.results?.find((r) => r.iso_3166_1 === region)?.release_dates ?? [];

  const theatrical = regionalReleases.find((r) => r.type === 3 || r.type === 2);
  const theatricalDate = theatrical?.release_date?.slice(0, 10) || "";
  const fallbackDate = item.release_date?.slice(0, 10) || "";
  const theaterMonth = formatReleaseMonth(theatricalDate || fallbackDate);

  let theaterStatus = "Coming soon in theaters";
  if (theatricalDate) {
    theaterStatus = theatricalDate > today
      ? (theaterMonth ? `Coming in ${theaterMonth}` : "Coming soon in theaters")
      : `In theaters (${theaterMonth || "Now playing"})`;
  } else if (fallbackDate) {
    theaterStatus = fallbackDate > today
      ? (theaterMonth ? `Coming in ${theaterMonth}` : "Coming soon in theaters")
      : `Released · ${theaterMonth || item.release_date?.slice(0, 4)}`;
  }

  const regionalWatch = item["watch/providers"]?.results?.[region];
  const providers: OttProvider[] = [];
  const seenProvider = new Set<number>();

  const groups: [TmdbProviderItem[] | undefined, OttProvider["type"]][] = [
    [regionalWatch?.flatrate, "stream"],
    [regionalWatch?.rent, "rent"],
    [regionalWatch?.buy, "buy"],
  ];

  for (const [list, type] of groups) {
    for (const p of list ?? []) {
      if (!p.provider_id || !p.provider_name || seenProvider.has(p.provider_id)) continue;
      seenProvider.add(p.provider_id);
      providers.push({
        id: p.provider_id,
        name: p.provider_name,
        logoUrl: p.logo_path ? `${logoBase}${p.logo_path}` : null,
        type,
      });
    }
  }

  const digital = regionalReleases.find((r) => r.type === 4);
  const digitalDate = digital?.release_date?.slice(0, 10) || "";
  const digitalMonth = formatReleaseMonth(digitalDate);

  const ottAvailable = providers.length > 0;
  let ottStatus = "Coming soon on OTT";
  if (ottAvailable) {
    ottStatus = "Available on OTT";
  } else if (digitalDate && digitalDate > today && digitalMonth) {
    ottStatus = `Coming in ${digitalMonth}`;
  }

  return {
    region,
    theaterStatus,
    ottStatus,
    ottAvailable,
    providers,
    unavailableMessage: ottAvailable ? null : "Coming Soon — This movie is not available in your region.",
  };
}

export function toFilmDetail(item: TmdbDetailMovie, region = "US"): FilmDetail | null {
  const base = toFilm(item);
  if (!base) return null;

  const cast: CastMember[] = (item.credits?.cast ?? [])
    .filter((c): c is NonNullable<typeof c> & { id: number; name: string } => Boolean(c.id && c.name))
    .sort((a, b) => (a.order ?? 999) - (b.order ?? 999))
    .slice(0, 18)
    .map((c) => ({
      id: c.id,
      name: c.name,
      character: c.character || "Cast",
      profileUrl: c.profile_path ? `${profileBase}${c.profile_path}` : null,
    }));

  const crewByDepartment: Record<string, CrewMember[]> = {};
  const directors: CrewMember[] = [];
  const seenInDept = new Map<string, CrewMember>();

  for (const raw of item.credits?.crew ?? []) {
    if (!raw.id || !raw.name) continue;
    const department = raw.department || "Crew";
    const job = raw.job || department;
    const profileUrl = raw.profile_path ? `${profileBase}${raw.profile_path}` : null;

    if (job === "Director" && !directors.some((d) => d.id === raw.id)) {
      directors.push({ id: raw.id, name: raw.name, job, department, profileUrl });
    }

    const key = `${department}:${raw.id}`;
    const existing = seenInDept.get(key);
    if (existing) {
      if (!existing.job.includes(job)) existing.job = `${existing.job}, ${job}`;
    } else {
      const member: CrewMember = { id: raw.id, name: raw.name, job, department, profileUrl };
      seenInDept.set(key, member);
      (crewByDepartment[department] ??= []).push(member);
    }
  }

  return {
    ...base,
    tagline: item.tagline || "",
    language: item.original_language || "",
    voteAverage: typeof item.vote_average === "number" && item.vote_average > 0 ? Math.round(item.vote_average * 10) / 10 : null,
    availability: buildAvailability(item, region),
    directors,
    cast,
    crewByDepartment,
  };
}
