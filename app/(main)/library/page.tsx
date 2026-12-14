import { FilmHome } from "@/components/frame/film-home";

export const metadata = { title: "My Library" };

export default function LibraryPage() {
  return <FilmHome view="library" />;
}
