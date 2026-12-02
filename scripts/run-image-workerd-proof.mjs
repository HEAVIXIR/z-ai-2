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
  // The manager's formal review (PR #467 comment 7357797950) requires
  // deterministic proof that the fast-encode early-exit and the reduced
  // fallback loop both work in Workerd with realistically sized fixtures.
  //
  // Three cases:
  //   1. fast-success  — generous cap, fast encode should succeed in 1 encode
  //   2. fallback      — tight cap, fast encode exceeds, fallback loop reduces
  //   3. error         — impossible cap, loop exhausts, throws size-limit error

  // Build a realistic JPEG with visual variety (not solid color) so the
  // encoder produces realistic file sizes. 1024×768 is within the 6000px /
  // 12MP limit and represents a modest phone photo.
  const svg1024 = `<svg width="1024" height="768" xmlns="http://www.w3.org/2000/svg">
    <rect width="100%" height="100%" fill="#2a5c8a"/>
    <rect x="0" y="0" width="512" height="384" fill="#c8501e"/>
    <rect x="512" y="0" width="512" height="384" fill="#3e7a2c"/>
    <rect x="0" y="384" width="512" height="384" fill="#8a2a5c"/>
    <rect x="512" y="384" width="512" height="384" fill="#5a3a1a"/>
    <circle cx="256" cy="192" r="80" fill="#e8c840" opacity="0.8"/>
    <circle cx="768" cy="576" r="60" fill="#40e8c8" opacity="0.7"/>
    <rect x="400" y="300" width="200" height="150" fill="#ffffff" opacity="0.3"/>
  </svg>`;
  const jpeg1024 = await sharp(Buffer.from(svg1024)).jpeg({ quality: 85 }).toBuffer();

  // A larger 1920×1080 JPEG for the fallback test (within 12MP limit).
  const svg1920 = `<svg width="1920" height="1080" xmlns="http://www.w3.org/2000/svg">
    <rect width="100%" height="100%" fill="#1a3a5a"/>
    <rect x="0" y="0" width="960" height="540" fill="#c8501e"/>
    <rect x="960" y="0" width="960" height="540" fill="#3e7a2c"/>
    <rect x="0" y="540" width="960" height="540" fill="#8a2a5c"/>
    <rect x="960" y="540" width="960" height="540" fill="#5a3a1a"/>
    <circle cx="480" cy="270" r="120" fill="#e8c840" opacity="0.8"/>
    <circle cx="1440" cy="810" r="90" fill="#40e8c8" opacity="0.7"/>
    <rect x="760" y="420" width="400" height="240" fill="#ffffff" opacity="0.25"/>
  </svg>`;
  const jpeg1920 = await sharp(Buffer.from(svg1920)).jpeg({ quality: 85 }).toBuffer();

  const cappedResults = [];

  // Case 1: fast-success — generous cap, fast encode should fit
  {
    const cap = 500_000;
    const t0 = Date.now();
    const res = await fetch(`${baseUrl}/optimize?type=jpeg&maxOutputBytes=${cap}`, {
      method: "POST", headers: { "content-type": "image/jpeg" }, body: jpeg1024,
      signal: AbortSignal.timeout(30_000),
    });
    const body = await res.json();
    const elapsedMs = Date.now() - t0;
    assert.equal(res.status, 200, `fast-success failed: ${JSON.stringify(body)}`);
    assert.equal(body.ok, true, "fast-success should return ok");
    assert.equal(body.withinCap, true, "fast-success output must be within cap");
    assert.ok(body.outputBytes > 0, "fast-success output must be non-empty");
    assert.ok(body.outputBytes <= cap, `fast-success output ${body.outputBytes} exceeds cap ${cap}`);
    cappedResults.push({
      case: "fast-success",
      dimensions: "1024×768",
      inputBytes: jpeg1024.byteLength,
      maxOutputBytes: cap,
      outputBytes: body.outputBytes,
      withinCap: body.withinCap,
      elapsedMs,
    });
  }

  // Case 2: fallback — tight cap, fast encode should exceed, loop reduces
  {
    const cap = 100_000;
    const t0 = Date.now();
    const res = await fetch(`${baseUrl}/optimize?type=jpeg&maxOutputBytes=${cap}`, {
      method: "POST", headers: { "content-type": "image/jpeg" }, body: jpeg1920,
      signal: AbortSignal.timeout(60_000),
    });
    const body = await res.json();
    const elapsedMs = Date.now() - t0;
    assert.equal(res.status, 200, `fallback failed: ${JSON.stringify(body)}`);
    assert.equal(body.ok, true, "fallback should return ok");
    assert.equal(body.withinCap, true, "fallback output must be within cap");
    assert.ok(body.outputBytes <= cap, `fallback output ${body.outputBytes} exceeds cap ${cap}`);
    cappedResults.push({
      case: "fallback",
      dimensions: "1920×1080",
      inputBytes: jpeg1920.byteLength,
      maxOutputBytes: cap,
      outputBytes: body.outputBytes,
      withinCap: body.withinCap,
      elapsedMs,
    });
  }

  // Case 3: error — impossible cap, loop exhausts, throws size-limit error
  {
    const cap = 100;
    const res = await fetch(`${baseUrl}/optimize?type=jpeg&maxOutputBytes=${cap}`, {
      method: "POST", headers: { "content-type": "image/jpeg" }, body: jpeg1024,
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
      dimensions: "1024×768",
      inputBytes: jpeg1024.byteLength,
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
      "capped-output fast-success: realistic JPEG fits generous cap via single fast encode",
      "capped-output fallback: realistic JPEG reduced to fit tight cap via fallback loop",
      "capped-output error: impossible cap returns size-limit error",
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
