import fs from "node:fs";
import path from "node:path";
import manifest from "./manifest";

describe("PWA manifest", () => {
  it("declares a stable id, standalone display, and valid icon files", () => {
    const data = manifest();

    expect(data.id).toBe("/");
    expect(data.start_url).toBe("/welcome");
    expect(data.display).toBe("standalone");
    expect(data.theme_color).toBe("#c1622a");
    expect(data.icons?.length).toBeGreaterThanOrEqual(3);
    expect(data.screenshots?.length).toBeGreaterThanOrEqual(2);

    for (const icon of data.icons ?? []) {
      const filePath = path.join(process.cwd(), "public", icon.src);
      expect(fs.existsSync(filePath)).toBe(true);
    }

    for (const shot of data.screenshots ?? []) {
      const filePath = path.join(process.cwd(), "public", shot.src);
      expect(fs.existsSync(filePath)).toBe(true);
    }

    const appleTouchPath = path.join(process.cwd(), "public", "apple-touch-icon.png");
    expect(fs.existsSync(appleTouchPath)).toBe(true);

    const swPath = path.join(process.cwd(), "public", "sw.js");
    expect(fs.existsSync(swPath)).toBe(true);
  });
});

