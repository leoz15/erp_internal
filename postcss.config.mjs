import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);

// ถ้านโยบาย Windows Application Control บล็อก native .node ของ lightningcss ให้ใช้โหมด JS fallback แทน
let useJsOptimizeFallback = false;
try {
  require("lightningcss");
} catch {
  useJsOptimizeFallback = true;
  const resolved = require.resolve("lightningcss");
  require.cache[resolved] = {
    id: resolved,
    filename: resolved,
    loaded: true,
    exports: {
      Features: {
        Nesting: 1,
        MediaQueries: 2,
        LogicalProperties: 4,
        DirSelector: 8,
        LightDark: 16,
      },
      transform: ({ code }) => ({ code, warnings: [] }),
    },
  };
}

const oxide = require("@tailwindcss/oxide");

// บน Windows ที่โฟลเดอร์มีภาษาไทย WASI Scanner.scan() จะอ่านไฟล์จาก path โดยตรงไม่ได้
// จึงอ่านไฟล์ใน src/ ด้วย Node fs แล้วส่งเข้า scanFiles() ทุกครั้ง พร้อมคืนรายการไฟล์ใน getter files
function collectSourceEntries(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectSourceEntries(full, out);
    } else if (/\.(tsx|ts|jsx|js|mdx)$/.test(entry.name)) {
      out.push({
        file: full,
        content: fs.readFileSync(full, "utf8"),
        extension: path.extname(entry.name).slice(1),
      });
    }
  }
  return out;
}

const origScan = oxide.Scanner.prototype.scan;
oxide.Scanner.prototype.scan = function patchedScan() {
  const baseRes = origScan.call(this) || [];
  const srcDir = path.join(process.cwd(), "src");
  const entries = collectSourceEntries(srcDir);
  if (entries.length === 0) return baseRes;
  const scanned = this.scanFiles(
    entries.map(({ content, extension }) => ({ content, extension })),
  );
  return Array.from(new Set([...baseRes, ...scanned]));
};

const origFilesDesc = Object.getOwnPropertyDescriptor(oxide.Scanner.prototype, "files");
Object.defineProperty(oxide.Scanner.prototype, "files", {
  configurable: true,
  enumerable: true,
  get() {
    const baseFiles = (origFilesDesc?.get ? origFilesDesc.get.call(this) : []) || [];
    const srcDir = path.join(process.cwd(), "src");
    const extraFiles = collectSourceEntries(srcDir).map((e) => e.file);
    return Array.from(new Set([...baseFiles, ...extraFiles]));
  },
});

export default {
  plugins: {
    "@tailwindcss/postcss": useJsOptimizeFallback ? { optimize: false } : {},
  },
};
