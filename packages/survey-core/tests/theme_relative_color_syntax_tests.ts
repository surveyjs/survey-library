import { describe, expect, it } from "vitest";
import * as fs from "fs";
import * as path from "path";

// Guards #12570: Safari 16.4-17.6 (iOS 17) parse relative color syntax only in rgb() and
// hsl(). They reject the legacy aliases rgba(from ...) and hsla(from ...), so a property
// that uses such a token falls back to its initial value (the error box lost its
// background). Modern browsers treat rgba()/hsla() as aliases of rgb()/hsl(), so writing
// rgb(from ...)/hsl(from ...) costs nothing.
const srcPath = path.resolve(__dirname, "../src");
const themeFolders = ["default-theme", "themes"];
const legacyRelativeColorRegex = /\b(rgba|hsla)\(\s*from\b/i;

function collectThemeFiles(dir: string): Array<string> {
  const result: Array<string> = [];
  fs.readdirSync(dir, { withFileTypes: true }).forEach((entry) => {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      result.push(...collectThemeFiles(fullPath));
    } else if (/\.(ts|scss)$/.test(entry.name)) {
      result.push(fullPath);
    }
  });
  return result;
}

function findLegacyRelativeColors(): Array<string> {
  const result: Array<string> = [];
  themeFolders.forEach((folder) => {
    collectThemeFiles(path.resolve(srcPath, folder)).forEach((filePath) => {
      fs.readFileSync(filePath, "utf8").split(/\r?\n/).forEach((line, index) => {
        if (legacyRelativeColorRegex.test(line)) {
          result.push(`${path.relative(srcPath, filePath).replace(/\\/g, "/")}:${index + 1}`);
        }
      });
    });
  });
  return result;
}

describe("Theme relative colors", () => {
  it("use rgb(from ...)/hsl(from ...), not rgba(from ...)/hsla(from ...), #12570", () => {
    expect(findLegacyRelativeColors()).toEqual([]);
  });
});
