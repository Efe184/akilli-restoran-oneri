// MapLibre, karo çözümlemeyi ayrı bir worker dosyasında yapar ve bu dosyayı çalışma
// anında bir URL'den yükler. Paketleyici dosyayı kendiliğinden kopyalamadığı için
// kurulumdan sonra public/ altına alıyoruz; harita bileşeni oradan okuyor.
import { copyFile, mkdir } from "node:fs/promises";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const root = dirname(dirname(fileURLToPath(import.meta.url)));
const source = join(
  dirname(require.resolve("maplibre-gl/package.json")),
  "dist",
  "maplibre-gl-worker.mjs",
);
const targetDir = join(root, "public", "maplibre");

await mkdir(targetDir, { recursive: true });
await copyFile(source, join(targetDir, "maplibre-gl-worker.mjs"));
console.log("MapLibre worker dosyası public/maplibre altına kopyalandı.");
