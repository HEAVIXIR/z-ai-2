# Browser E2E smoke tests

The Playwright suite validates the current Integration build in a real Chromium browser at mobile, tablet, and desktop viewport sizes.

## Run locally

    bun install --frozen-lockfile
    bunx playwright install chromium
    bun run build
    bun run test:e2e:browser

The test runner starts the already-built Next.js production server on 127.0.0.1:3000. Set DATABASE_URL, STORE_DATABASE_URL, NEXTAUTH_URL, and NEXTAUTH_SECRET to isolated local test values before running.

The suite covers public route rendering, RTL document metadata, horizontal overflow, keyboard navigation, login/registration accessible names, anonymous Store catalogue reads, anonymous admin-page redirects, and rejection of unauthenticated admin inventory API access.

It does not submit forms, create accounts, mutate database rows, or perform payments. CI uploads traces, screenshots, and the HTML report on every run for diagnosis.
