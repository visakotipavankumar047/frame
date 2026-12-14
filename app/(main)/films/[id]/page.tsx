import { Suspense } from "react";
import { FilmDetail } from "@/components/frame/film-detail";

async function FilmDetailLoader({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <FilmDetail id={id} />;
}

export default function FilmDetailPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<div className="p-8 text-secondary" role="status">Loading film…</div>}>
      <FilmDetailLoader params={params} />
    </Suspense>
  );
}
