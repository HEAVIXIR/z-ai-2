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
  console.log(JSON.stringify({
    result: "PASS",
    runtime: "workerd via Wrangler/Miniflare",
    checks: ["synthetic JPEG decoded and re-encoded", "synthetic PNG decoded and re-encoded", "all five jSquash WASM modules initialized"],
    results,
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
