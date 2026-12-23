/**
 * The Equal Earth projection (Šavrič, Patterson and Jenny, 2018), from degrees to a plane whose
 * unit is the globe's radius: x to the east, y to the north. Areas keep their true relation.
 */
export function equalEarth(lon: number, lat: number): readonly [x: number, y: number] {
  const m = Math.sqrt(3) / 2;
  const theta = Math.asin(m * Math.sin((lat * Math.PI) / 180));
  const t2 = theta ** 2;
  const t6 = t2 ** 3;
  // The polynomial of the paper, A1 to A4.
  const y = theta * (1.340264 - 0.081106 * t2 + t6 * (0.000893 + 0.003796 * t2));
  const slope = 1.340264 - 3 * 0.081106 * t2 + t6 * (7 * 0.000893 + 9 * 0.003796 * t2);
  return [(((lon * Math.PI) / 180) * Math.cos(theta)) / (m * slope), y];
}
