import { readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const workerPath = path.join(root, ".open-next", "worker.js");
const marker = "/* HEAVIX_PRECOMPILED_WASM_MODULES_V3 */";

const wasmClients = [
  {
    key: "worker-client",
    name: "PRISMA_WORKER_CLIENT_WASM",
    source: path.join(root, "src", "lib", "generated", "worker-client", "internal", "query_compiler_bg.wasm"),
  },
  {
    key: "store-worker-client",
    name: "PRISMA_STORE_WORKER_CLIENT_WASM",
    source: path.join(root, "src", "lib", "generated", "store-worker-client", "internal", "query_compiler_bg.wasm"),
  },
];

for (const client of wasmClients) {
  const info = await stat(client.source);
  if (info.size === 0) throw new Error("Generated Prisma WASM file is empty: " + client.source);
  const classPath = path.join(root, "src", "lib", "generated", client.key, "internal", "class.ts");
  const classSource = await readFile(classPath, "utf8");
  if (!classSource.includes("__HEAVIX_PRISMA_QUERY_COMPILER_WASM_MODULES__")) {
    throw new Error("Prisma client loader was not patched before Next build: " + client.key);
  }
}

const wasmFiles = {
  JPEG_DEC_WASM: "../node_modules/@jsquash/jpeg/codec/dec/mozjpeg_dec.wasm",
  PNG_WASM: "../node_modules/@jsquash/png/codec/pkg/squoosh_png_bg.wasm",
  WEBP_DEC_WASM: "../node_modules/@jsquash/webp/codec/dec/webp_dec.wasm",
  WEBP_ENC_WASM: "../node_modules/@jsquash/webp/codec/enc/webp_enc.wasm",
  RESIZE_WASM: "../node_modules/@jsquash/resize/lib/resize/pkg/squoosh_resize_bg.wasm",
};

const prismaImports = wasmClients
  .map((client) =>
    "import " + client.name + " from " +
    JSON.stringify("../src/lib/generated/" + client.key + "/internal/query_compiler_bg.wasm") + ";",
  );

const imageRegistry = [
  "globalThis.__HEAVIX_WASM_MODULES__ = Object.freeze({",
  "  JPEG_DEC_WASM,",
  "  PNG_WASM,",
  "  WEBP_DEC_WASM,",
  "  WEBP_ENC_WASM,",
  "  RESIZE_WASM,",
  "});",
].join("\n");

const prismaRegistry = [
  "globalThis.__HEAVIX_PRISMA_QUERY_COMPILER_WASM_MODULES__ = Object.freeze({",
  ...wasmClients.map((client) => "  " + JSON.stringify(client.key) + ": " + client.name + ","),
  "});",
].join("\n");

const source = await readFile(workerPath, "utf8");
const additions = [];
if (!source.includes(marker)) additions.push(marker);

// Treat each registry independently. A previous build may already contain the
// shared marker and Prisma registry while lacking the image codec registry.
// In that case the old marker-only guard silently skipped the five jSquash
// imports, leaving every valid JPEG/PNG upload to fail in the Worker.
for (const [name, relativePath] of Object.entries(wasmFiles)) {
  const importLine = "import " + name + " from " + JSON.stringify(
    "../" + relativePath.replaceAll("\\", "/").replace(/^\.\.\//, ""),
  ) + ";";
  if (!source.includes(importLine)) additions.push(importLine);
}
for (const [index, client] of wasmClients.entries()) {
  const importLine = "import " + client.name + " from " +
    JSON.stringify("../src/lib/generated/" + client.key + "/internal/query_compiler_bg.wasm") + ";";
  if (!source.includes(importLine)) additions.push(importLine);
}
if (!source.includes("globalThis.__HEAVIX_WASM_MODULES__ = Object.freeze({")) {
  additions.push(imageRegistry);
}
if (!source.includes("globalThis.__HEAVIX_PRISMA_QUERY_COMPILER_WASM_MODULES__ = Object.freeze({")) {
  additions.push(prismaRegistry);
}

if (additions.length > 0) {
  await writeFile(workerPath, additions.join("\n") + "\n" + source, "utf8");
  console.log("HEAVIX Worker WASM bootstrap repaired:", JSON.stringify({
    markerAdded: !source.includes(marker),
    imageRegistryAdded: !source.includes("globalThis.__HEAVIX_WASM_MODULES__ = Object.freeze({"),
    prismaRegistryAdded: !source.includes("globalThis.__HEAVIX_PRISMA_QUERY_COMPILER_WASM_MODULES__ = Object.freeze({"),
    importsAdded: additions.filter((item) => item.startsWith("import ")).length,
  }));
} else {
  console.log("HEAVIX image and Prisma WASM registries already attached");
}
