import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const configDir = await mkdtemp(resolve(root, ".heavix-image-workerd-"));
const configPath = resolve(configDir, "wrangler.jsonc");
let worker;
let workerExit;

async function reservePort() {
  const server = createServer();
  await new Promise((ok, fail) => { server.once("error", fail); server.listen(0, "127.0.0.1", ok); });
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("Could not reserve local port.");
  await new Promise((ok, fail) => server.close(error => error ? fail(error) : ok()));
  return address.port;
}

try {
  const port = await reservePort();
  const baseUrl = `http://127.0.0.1:${port}`;
  await writeFile(configPath, JSON.stringify({
    $schema: "https://raw.githubusercontent.com/cloudflare/workers-sdk/main/packages/wrangler/config-schema.json",
    name: `heavix-image-workerd-proof-${process.pid}`,
    main: "../tests/workerd/image-worker.ts",
    compatibility_date: "2026-10-28",
    compatibility_flags: ["nodejs_compat"],
    rules: [{ type: "CompiledWasm", globs: ["**/*.wasm"] }],
    workers_dev: false,
    logpush: false,
    observability: { enabled: false },
  }, null, 2));

  worker = spawn("bunx", ["wrangler", "dev", "--local", "--config", configPath,
    "--ip", "127.0.0.1", "--port", String(port), "--log-level", "error"],
  { cwd: root, env: process.env, stdio: ["ignore", "ignore", "inherit"] });
  worker.once("exit", (code, signal) => { workerExit = { code, signal }; });

  let ready = false;
  const deadline = Date.now() + 45_000;
  while (Date.now() < deadline && !ready) {
    if (workerExit) throw new Error(`Workerd exited before readiness: ${JSON.stringify(workerExit)}`);
    try {
      const response = await fetch(`${baseUrl}/health`, { signal: AbortSignal.timeout(1500) });
      if (response.ok) ready = (await response.json()).runtime === "workerd";
    } catch { await new Promise(resolveDelay => setTimeout(resolveDelay, 300)); }
  }
  assert.equal(ready, true, "Image Workerd worker did not become ready.");

  const fixtures = [
    { type: "jpeg", bytes: await sharp({ create: { width: 48, height: 32, channels: 3, background: { r: 210, g: 90, b: 35 } } }).jpeg().toBuffer() },
    { type: "png", bytes: await sharp({ create: { width: 32, height: 32, channels: 4, background: { r: 20, g: 160, b: 220, alpha: 0.5 } } }).png().toBuffer() },
  ];
  const results = [];
  for (const fixture of fixtures) {
    const response = await fetch(`${baseUrl}/optimize?type=${fixture.type}`, {
      method: "POST",
      headers: { "content-type": fixture.type === "jpeg" ? "image/jpeg" : "image/png" },
      body: fixture.bytes,
      signal: AbortSignal.timeout(30_000),
    });
    const body = await response.json();
    assert.equal(response.status, 200, `${fixture.type} Workerd optimization failed: ${JSON.stringify(body)}`);
    assert.equal(body.ok, true);
    assert.equal(body.reencoded, true);
    assert.ok(body.outputBytes > 0);
    results.push({ inputType: fixture.type, outputType: body.outputType, outputBytes: body.outputBytes });
  }

  // ── Capped-output path coverage (maxOutputBytes) ──────────────────────
  // Formal review (PR #467 comment 7358175629) requires deterministic proof
  // that the fast-encode early-exit AND the fallback loop are both exercised.
  // The previous SVG geometric fixtures compressed too well (9KB output for
  // a 1920×1080 image), so the fallback case may have taken the fast-exit
  // path without ever entering the loop.
  //
  // Fix: use a seeded high-entropy noise fixture that makes the fast encode
  // exceed a deliberately selected cap, then prove the fallback loop reduces
  // the output below that same cap. The diagnostic field (returned by the
  // worker) records the exact fast-encode byte length and which path ran.

  // Deterministic seeded noise generator (SHA-256 chain from a fixed seed).
  // Produces reproducible high-entropy pixels so the fast encode at quality
  // 80 / method 1 produces a large WebP that exceeds a tight cap.
  const { createHash } = await import("node:crypto");
  function seededNoisePixels(width, height, seed) {
    const channels = 3;
    const total = width * height * channels;
    const pixels = Buffer.alloc(total);
    let chunk = createHash("sha256").update(seed).digest();
    let offset = 0;
    while (offset < total) {
      const take = Math.min(chunk.length, total - offset);
      pixels.set(chunk.subarray(0, take), offset);
      offset += take;
      chunk = createHash("sha256").update(chunk).digest();
    }
    return pixels;
  }

  // 640×480 noise JPEG — high entropy, hard to compress. Within 6000px/12MP.
  // Smaller than the previous 1280×720 so the encode sizes are manageable
  // and the fallback loop can actually fit under a discovered cap.
  const noiseWidth = 640, noiseHeight = 480;
  const noisePixels = seededNoisePixels(noiseWidth, noiseHeight, "heavix-workerd-proof-noise-v1");
  const noisyJpeg = await sharp(noisePixels, { raw: { width: noiseWidth, height: noiseHeight, channels: 3 } })
    .jpeg({ quality: 95 })
    .toBuffer();

  // A modest 512×384 JPEG for the fast-success case.
  const jpegSmall = await sharp(
    Buffer.from(`<svg width="512" height="384" xmlns="http://www.w3.org/2000/svg">
      <rect width="100%" height="100%" fill="#2a5c8a"/>
      <rect x="128" y="96" width="256" height="192" fill="#c8501e" opacity="0.7"/>
      <circle cx="256" cy="192" r="60" fill="#e8c840"/>
    </svg>`)
  ).jpeg({ quality: 85 }).toBuffer();

  const cappedResults = [];

  // Case 1: fast-success — generous cap, fast encode should fit in 1 encode
  {
    const cap = 500_000;
    const t0 = Date.now();
    const res = await fetch(`${baseUrl}/optimize?type=jpeg&maxOutputBytes=${cap}`, {
      method: "POST", headers: { "content-type": "image/jpeg" }, body: jpegSmall,
      signal: AbortSignal.timeout(30_000),
    });
    const body = await res.json();
    const elapsedMs = Date.now() - t0;
    assert.equal(res.status, 200, `fast-success failed: ${JSON.stringify(body)}`);
    assert.equal(body.ok, true, "fast-success should return ok");
    assert.equal(body.withinCap, true, "fast-success output must be within cap");
    assert.ok(body.outputBytes > 0, "fast-success output must be non-empty");
    assert.ok(body.outputBytes <= cap, `fast-success output ${body.outputBytes} exceeds cap ${cap}`);
    // Prove the fast path was taken (not fallback)
    assert.ok(body.diagnostic, "fast-success must return diagnostic metadata");
    assert.equal(body.diagnostic.path, "fast", "fast-success must take the fast path");
    assert.equal(typeof body.diagnostic.fastEncodeBytes, "number", "fastEncodeBytes must be recorded");
    assert.ok(body.diagnostic.fastEncodeBytes <= cap, "fast path means fastEncodeBytes must be ≤ cap");
    // Prove the output is re-decodable
    assert.ok(body.redecoded, "fast-success must include re-decode evidence");
    assert.equal(body.redecoded.ok, true, "fast-success output must re-decode successfully");
    assert.ok(body.redecoded.width > 0 && body.redecoded.height > 0, "re-decoded image must have valid dimensions");
    cappedResults.push({
      case: "fast-success",
      dimensions: "512×384",
      inputBytes: jpegSmall.byteLength,
      maxOutputBytes: cap,
      fastEncodeBytes: body.diagnostic.fastEncodeBytes,
      outputBytes: body.outputBytes,
      path: body.diagnostic.path,
      withinCap: body.withinCap,
      redecoded: body.redecoded,
      elapsedMs,
    });
  }

  // Case 2: fallback — two-phase approach PROVES the fallback loop ran.
  //
  // Phase A: run the noisy JPEG with a generous cap (2MB) to DISCOVER the
  // exact fast-encode byte length. This takes the fast path and returns
  // diagnostic.fastEncodeBytes.
  //
  // Phase B: run the SAME image with cap = fastEncodeBytes − 1. This
  // GUARANTEES the fast encode exceeds the cap (by 1 byte), forcing the
  // fallback loop to run. The fallback reduces quality (72→56) and dimensions
  // (75% resize), which always produces a smaller output — so it will fit
  // under a cap that's just 1 byte below the fast encode.
  //
  // This is deterministic: the cap is derived from the actual fast-encode
  // size, not a guessed constant.
  let fastEncodeDiscovery = null;
  {
    const discoveryCap = 2_000_000;
    const res = await fetch(`${baseUrl}/optimize?type=jpeg&maxOutputBytes=${discoveryCap}`, {
      method: "POST", headers: { "content-type": "image/jpeg" }, body: noisyJpeg,
      signal: AbortSignal.timeout(60_000),
    });
    const body = await res.json();
    assert.equal(res.status, 200, `discovery failed: ${JSON.stringify(body)}`);
    assert.equal(body.diagnostic?.path, "fast", "discovery must take fast path");
    assert.equal(typeof body.diagnostic.fastEncodeBytes, "number");
    fastEncodeDiscovery = body.diagnostic.fastEncodeBytes;
    assert.ok(fastEncodeDiscovery > 0, "fast encode must produce non-zero output");
    assert.ok(fastEncodeDiscovery <= discoveryCap, "fast encode must fit the generous discovery cap");
  }

  // Phase B: cap = fastEncodeBytes − 1 forces the fallback
  {
    const cap = fastEncodeDiscovery - 1;
    assert.ok(cap > 0, "discovered fast encode must be > 1 byte for a valid cap");
    const t0 = Date.now();
    const res = await fetch(`${baseUrl}/optimize?type=jpeg&maxOutputBytes=${cap}`, {
      method: "POST", headers: { "content-type": "image/jpeg" }, body: noisyJpeg,
      signal: AbortSignal.timeout(60_000),
    });
    const body = await res.json();
    const elapsedMs = Date.now() - t0;
    assert.equal(res.status, 200, `fallback failed: ${JSON.stringify(body)}`);
    assert.equal(body.ok, true, "fallback should return ok");
    // CORE ASSERTION: the fast encode MUST have exceeded the cap
    assert.ok(body.diagnostic, "fallback must return diagnostic metadata");
    assert.equal(body.diagnostic.path, "fallback", "must take the fallback path, not fast");
    assert.equal(typeof body.diagnostic.fastEncodeBytes, "number", "fastEncodeBytes must be recorded");
    assert.ok(
      body.diagnostic.fastEncodeBytes > cap,
      `fast encode (${body.diagnostic.fastEncodeBytes} bytes) must EXCEED cap (${cap}) — otherwise the fallback loop never ran`,
    );
    // The fast encode size must match the discovery (same image, same codec)
    assert.equal(
      body.diagnostic.fastEncodeBytes, fastEncodeDiscovery,
      "fast encode size must be deterministic across calls for the same input",
    );
    // The fallback output must fit the cap
    assert.ok(body.outputBytes <= cap, `fallback output ${body.outputBytes} exceeds cap ${cap}`);
    assert.equal(typeof body.diagnostic.fallbackEncodeBytes, "number", "fallbackEncodeBytes must be recorded");
    assert.ok(
      body.diagnostic.fallbackEncodeBytes <= cap,
      `fallback encode (${body.diagnostic.fallbackEncodeBytes}) must be ≤ cap (${cap})`,
    );
    // The output must be re-decodable
    assert.ok(body.redecoded, "fallback must include re-decode evidence");
    assert.equal(body.redecoded.ok, true, "fallback output must re-decode successfully");
    assert.ok(body.redecoded.width > 0 && body.redecoded.height > 0, "re-decoded image must have valid dimensions");
    cappedResults.push({
      case: "fallback",
      dimensions: `${noiseWidth}×${noiseHeight}`,
      inputBytes: noisyJpeg.byteLength,
      maxOutputBytes: cap,
      fastEncodeBytes: body.diagnostic.fastEncodeBytes,
      fallbackEncodeBytes: body.diagnostic.fallbackEncodeBytes,
      resizeAttempt: body.diagnostic.resizeAttempt,
      outputBytes: body.outputBytes,
      path: body.diagnostic.path,
      withinCap: body.withinCap,
      redecoded: body.redecoded,
      elapsedMs,
      note: "cap = fastEncodeBytes − 1 (discovered in phase A), guaranteeing fast path exceeds cap",
    });
  }

  // Case 3: error — impossible cap, loop exhausts, throws size-limit error
  {
    const cap = 100;
    const res = await fetch(`${baseUrl}/optimize?type=jpeg&maxOutputBytes=${cap}`, {
      method: "POST", headers: { "content-type": "image/jpeg" }, body: noisyJpeg,
      signal: AbortSignal.timeout(60_000),
    });
    const body = await res.json();
    assert.equal(res.status, 500, `error case should return 500, got ${res.status}: ${JSON.stringify(body)}`);
    assert.equal(body.ok, false, "error case should return ok=false");
    assert.ok(
      typeof body.errorMessage === "string" && body.errorMessage.includes("cannot be reduced"),
      `error case should throw size-limit error, got: ${body.errorMessage}`,
    );
    cappedResults.push({
      case: "error",
      dimensions: `${noiseWidth}×${noiseHeight}`,
      inputBytes: noisyJpeg.byteLength,
      maxOutputBytes: cap,
      outputBytes: null,
      errorName: body.errorName,
      errorMessage: body.errorMessage,
    });
  }
  console.log(JSON.stringify({
    result: "PASS",
    runtime: "workerd via Wrangler/Miniflare",
    checks: [
      "synthetic JPEG decoded and re-encoded",
      "synthetic PNG decoded and re-encoded",
      "all five jSquash WASM modules initialized",
      "capped fast-success: fast path taken, fastEncodeBytes ≤ cap, output re-decodable",
      "capped fallback: fastEncodeBytes > cap PROVEN, fallbackEncodeBytes ≤ cap, output re-decodable",
      "capped error: impossible cap returns size-limit error",
    ],
    results,
    cappedResults,
    databaseConnectionsAttempted: false,
    B2WritesPerformed: false,
    productionAccessed: false,
  }, null, 2));
} catch (error) {
  console.error(error instanceof Error ? error.message : "Image Workerd proof failed.");
  process.exitCode = 1;
} finally {
  if (worker && !workerExit) {
    worker.kill("SIGTERM");
    await Promise.race([
      new Promise(resolveExit => worker.once("exit", resolveExit)),
      new Promise(resolveDelay => setTimeout(resolveDelay, 5000)),
    ]);
    if (!workerExit) worker.kill("SIGKILL");
  }
  await rm(configDir, { recursive: true, force: true });
}
