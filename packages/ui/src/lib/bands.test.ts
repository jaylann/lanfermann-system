import { describe, expect, it } from "vitest";

import { type Band, bandOf, lighthouseBands } from "./bands";

describe("bandOf", () => {
  it("counts a band's edges in", () => {
    expect(bandOf(100, lighthouseBands)?.tone).toBe("success");
    expect(bandOf(90, lighthouseBands)?.tone).toBe("success");
    expect(bandOf(89.9, lighthouseBands)?.tone).toBe("warning");
    expect(bandOf(50, lighthouseBands)?.tone).toBe("warning");
    expect(bandOf(49, lighthouseBands)?.tone).toBe("danger");
    expect(bandOf(0, lighthouseBands)?.tone).toBe("danger");
  });

  it("reads bands where less is better", () => {
    const time: Band[] = [
      { upTo: 2500, tone: "success" },
      { upTo: 4000, tone: "warning" },
      { tone: "danger" },
    ];
    expect(bandOf(2500, time)?.tone).toBe("success");
    expect(bandOf(2501, time)?.tone).toBe("warning");
    expect(bandOf(4000, time)?.tone).toBe("warning");
    expect(bandOf(9000, time)?.tone).toBe("danger");
  });

  it("puts no number in no band", () => {
    expect(bandOf(null, lighthouseBands)).toBeUndefined();
    expect(bandOf(undefined, lighthouseBands)).toBeUndefined();
    expect(bandOf(Number.NaN, lighthouseBands)).toBeUndefined();
    expect(bandOf(74, undefined)).toBeUndefined();
  });

  it("leaves out a number no range holds", () => {
    expect(bandOf(10, [{ from: 50, tone: "success" }])).toBeUndefined();
    expect(bandOf(60, [{ from: 50, upTo: 59, tone: "warning" }])).toBeUndefined();
  });

  it("takes the first band that fits", () => {
    const bands: Band[] = [
      { from: 50, tone: "warning" },
      { from: 90, tone: "success" },
    ];
    expect(bandOf(95, bands)?.tone).toBe("warning");
  });
});
