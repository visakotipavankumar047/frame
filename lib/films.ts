export const opinionLimit = 1000;

export type Film = {
  id: number;
  title: string;
  year: string;
  runtime: number | null;
  genres: string[];
  language?: string;
  overview: string;
  posterUrl: string;
  backdropUrl?: string;
};

export type ReleaseChannel = "Theater" | "OTT";

export type ReleaseFilm = Film & {
  releaseDate: string;
  channel: ReleaseChannel;
};

export type FilmEntry = {
  filmId: number;
  saved: boolean;
  rating: number | null;
  opinion: string;
};

export type Library = { signedIn: boolean; entries: FilmEntry[] };

export function filmSlug(title: string, id: number) {
  const slug = title
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug ? `${slug}-${id}` : String(id);
}

export function filmHref(film: Pick<Film, "id" | "title">) {
  return `/films/${filmSlug(film.title, film.id)}`;
}

export function formatReleaseMonth(dateStr?: string) {
  if (!dateStr) return "";
  const parsed = new Date(`${dateStr.slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return "";
  return new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric", timeZone: "UTC" }).format(parsed);
}

export type OttProvider = {
  id: number;
  name: string;
  logoUrl: string | null;
  type: "stream" | "rent" | "buy";
};

export type RegionAvailability = {
  region: string;
  theaterStatus: string;
  ottStatus: string;
  ottAvailable: boolean;
  providers: OttProvider[];
  unavailableMessage: string | null;
};

export type CastMember = {
  id: number;
  name: string;
  character: string;
  profileUrl: string | null;
};

export type CrewMember = {
  id: number;
  name: string;
  job: string;
  department: string;
  profileUrl: string | null;
};

export type FilmDetail = Film & {
  tagline: string;
  language: string;
  voteAverage: number | null;
  availability: RegionAvailability;
  directors: CrewMember[];
  cast: CastMember[];
  crewByDepartment: Record<string, CrewMember[]>;
};
