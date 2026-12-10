import { execFileSync } from "node:child_process";

const token = process.env.CLOUDFLARE_API_TOKEN;
const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
const scriptTag = process.env.CLOUDFLARE_SCRIPT_TAG;
const branch = process.env.HEAVIX_EXPECTED_BRANCH;
const baseSha = process.env.HEAVIX_EXPECTED_BASE_SHA;

if (!token || !accountId || !scriptTag || !branch) {
  throw new Error("Missing Cloudflare Preview readiness configuration.");
}

const apiBase = `https://api.cloudflare.com/client/v4/accounts/${accountId}/builds/workers/${scriptTag}`;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function isBuildIncludedPath(path) {
  return (
    /^(src|prisma|public|scripts)\//.test(path) ||
    /^(package\.json|bun\.lock|next\.config\.ts|open-next\.config\.ts|wrangler\.jsonc|components\.json|postcss\.config\.mjs|tailwind\.config\.ts|tsconfig(\.worker)?\.json)$/.test(path)
  );
}

function latestSourceCommitAfterBase() {
  if (!baseSha) return null;
  const output = execFileSync(
    "git",
    ["log", "--format=%H", "--name-only", `${baseSha}..HEAD`],
    { encoding: "utf8" },
  );
  let commit = null;
  for (const rawLine of output.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (/^[0-9a-f]{40}$/i.test(line)) {
      commit = line;
      continue;
    }
    if (commit && line && isBuildIncludedPath(line)) return commit;
  }
  return null;
}

async function cloudflareGet(path) {
  const response = await fetch(`https://api.cloudflare.com/client/v4${path}`, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/json",
    },
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok || !payload?.success) {
    const errors = Array.isArray(payload?.errors)
      ? payload.errors.map((item) => item.message).filter(Boolean).join("; ")
      : "";
    throw new Error(`Cloudflare API ${response.status}: ${errors || "request failed"}`);
  }
  return payload;
}

const targetCommit = latestSourceCommitAfterBase();
console.log(
  `Waiting for branch Preview ${branch}; target source commit: ${targetCommit ?? "latest successful build"}`,
);

const previewPayload = await cloudflareGet(
  `/accounts/${accountId}/builds/workers/${scriptTag}/previews?per_page=100&page=1`,
);
const preview = (previewPayload.result ?? []).find((item) => item.branch === branch);
if (!preview?.preview_id) {
  throw new Error(`No Cloudflare Worker Preview is registered for branch ${branch}.`);
}

const maxAttempts = 54;
let lastState = "";
for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
  const buildsPayload = await cloudflareGet(
    `/accounts/${accountId}/builds/workers/${scriptTag}/previews/${preview.preview_id}/builds?per_page=20&page=1`,
  );
  const builds = Array.isArray(buildsPayload.result) ? buildsPayload.result : [];
  const build = targetCommit
    ? builds.find((item) => item.build_trigger_metadata?.commit_hash === targetCommit)
    : builds.find((item) => item.status === "stopped" && item.build_outcome === "success");

  if (build) {
    const state = `${build.status}/${build.build_outcome ?? "pending"}`;
    if (state !== lastState) {
      console.log(`Preview build ${build.build_uuid}: ${state}`);
      lastState = state;
    }
    if (build.status === "stopped" && build.build_outcome === "success") {
      console.log(`Preview is ready at the expected source commit ${build.build_trigger_metadata?.commit_hash ?? "latest successful build"}.`);
      process.exit(0);
    }
    if (build.status === "stopped") {
      throw new Error(`Cloudflare Preview build ${build.build_uuid} ended with outcome ${build.build_outcome ?? "unknown"}.`);
    }
  } else if (attempt === 1 || attempt % 6 === 0) {
    console.log(`Waiting for Cloudflare to start the Preview build (attempt ${attempt}/${maxAttempts}).`);
  }

  if (attempt < maxAttempts) await sleep(10_000);
}

throw new Error("Timed out waiting for the matching Cloudflare Worker Preview build.");
