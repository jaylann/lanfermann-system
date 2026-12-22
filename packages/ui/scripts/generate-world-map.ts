/**
 * Writes the outlines of the `WorldMap` (`src/components/world-map/outlines.generated.ts`) from
 * Natural Earth's countries, which are in the public domain:
 *
 *   bun run gen:world-map                                  fetches the two files (14 MB)
 *   bun run gen:world-map <110m.geojson> <10m.geojson>     reads them from disk
 *
 * The files are those of one commit, and a file that is not the one named here is refused, so the
 * outlines change only when someone means them to: a newer world is a new commit, two new sums, and
 * a look at every table in `render-world-map.ts`.
 */
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";

import { drawWorld, renderWorldMap } from "./render-world-map.ts";

/** Version 5.2.0-pre of github.com/nvkelso/natural-earth-vector. */
const COMMIT = "ca96624a56bd078437bca8184e78163e5039ad19";
const COARSE = {
  file: "ne_110m_admin_0_countries.geojson",
  sha256: "6866c877d39cba9c357620878839b336d569f8c662d3cfab4cb1dbe2d39c977f",
};
const DETAILED = {
  file: "ne_10m_admin_0_countries.geojson",
  sha256: "239eec57ac17f100a11e2536cffc56752c318b50ae765b0918ff7aab4ce8f255",
};

async function read(source: typeof COARSE, path: string | undefined): Promise<unknown> {
  let bytes: Uint8Array;
  if (path === undefined) {
    const answer = await fetch(
      `https://raw.githubusercontent.com/nvkelso/natural-earth-vector/${COMMIT}/geojson/${source.file}`,
    );
    if (!answer.ok) throw new Error(`${source.file}: the server answered ${answer.status}.`);
    bytes = new Uint8Array(await answer.arrayBuffer());
  } else {
    bytes = await readFile(path);
  }
  if (createHash("sha256").update(bytes).digest("hex") !== source.sha256) {
    throw new Error(`${source.file} is not the file of commit ${COMMIT.slice(0, 8)}.`);
  }
  return JSON.parse(new TextDecoder().decode(bytes));
}

const [coarse, detailed] = process.argv.slice(2);
const world = drawWorld(await read(COARSE, coarse), await read(DETAILED, detailed));
const target = new URL("../src/components/world-map/outlines.generated.ts", import.meta.url);
const text = renderWorldMap(
  world,
  `Admin 0 Countries, 1:110m and 1:10m, commit ${COMMIT.slice(0, 8)}`,
);
await writeFile(target, text);
console.log(
  `wrote ${target.pathname} (${world.outlines.length} outlines, ${world.points.length} points, ` +
    `${text.length} characters)`,
);
