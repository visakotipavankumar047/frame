import { parseRegion } from "./region";

type Point = [longitude: number, latitude: number];
type Ring = Point[];
type Country = [code: string, polygons: Ring[][]];

function containsPoint(ring: Ring, [x, y]: Point) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [x1, y1] = ring[i];
    const [x2, y2] = ring[j];
    if ((y1 > y) !== (y2 > y) && x < ((x2 - x1) * (y - y1)) / (y2 - y1) + x1) {
      inside = !inside;
    }
  }
  return inside;
}

// Natural Earth 1:110m admin-0 boundaries, v5.1.2 (public domain).
// Load only on request. The coordinates are used entirely in the browser.
export async function countryAt(longitude: number, latitude: number, signal: AbortSignal) {
  const response = await fetch("/location/countries.json", { signal });
  if (!response.ok) return "";

  const countries = await response.json() as Country[];
  const point: Point = [longitude, latitude];
  const match = countries.find(([, polygons]) => polygons.some(([boundary, ...holes]) =>
    containsPoint(boundary, point) && !holes.some((hole) => containsPoint(hole, point)),
  ));
  return parseRegion(match?.[0]);
}
