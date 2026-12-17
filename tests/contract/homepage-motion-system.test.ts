import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";

const read = (file: string) => fs.readFileSync(path.resolve(process.cwd(), file), "utf8");

describe("homepage premium motion system", () => {
  const sectionFrame = read("src/components/home/HomepageSectionFrame.tsx");
  const globalStyles = read("src/app/globals.css");
  const classicHero = read("src/components/home/Hero.tsx");
  const cinematicHero = read("src/components/home/CinematicIndustrialHero.tsx");
  const trustedBrands = read("src/components/home/TrustedBrandsSection.tsx");
  const holoInteraction = read("src/components/home/hero-holo-interaction.ts");
  const holoAnchor = read("src/components/home/HeroHoloAnchor.tsx");

  it("uses varied scroll-reveal presets for homepage sections", () => {
    expect(sectionFrame).toMatch(/categories:\s*"rise"/);
    expect(sectionFrame).toContain('"hot-searches": "clip"');
    expect(sectionFrame).toMatch(/recommendations:\s*"depth"/);
    expect(sectionFrame).toContain('"latest-ads": "soft"');
    expect(globalStyles).toContain(".hp-section-motion-rise[data-motion-ready=\"true\"][data-motion-visible=\"false\"]");
    expect(globalStyles).toContain(".hp-section-motion-clip[data-motion-ready=\"true\"][data-motion-visible=\"false\"]");
  });

  it("keeps the existing approved continuous and sale motion sections unchanged", () => {
    expect(sectionFrame).toContain('"trusted-brands": "none"');
    expect(sectionFrame).toContain('"exclusive-sale": "none"');
    expect(trustedBrands).toContain("ticker-track");
    expect(globalStyles).toContain(".fade-slide-up.in-view");
  });

  it("applies the holo surface only to the three hero-card renderers", () => {
    expect(classicHero.match(/hero-holo-card/g)?.length).toBe(2);
    expect(cinematicHero).toContain("<HeroHoloAnchor");
    expect(holoAnchor).toContain("hero-holo-card");
    expect(globalStyles).toContain(".hero-holo-card::before");
    expect(globalStyles).toContain(".hero-holo-card::after");
    expect(classicHero).toContain("onPointerMove={updateHeroHoloPointer}");
    expect(holoAnchor).toContain("onPointerMove={updateHeroHoloPointer}");
    expect(holoInteraction).toContain('setProperty("--holo-x"');
    expect(holoInteraction).toContain('setProperty("--holo-rotate-y"');
  });

  it("preserves accessibility and legacy section configuration", () => {
    expect(sectionFrame).toContain('window.matchMedia("(prefers-reduced-motion: reduce)")');
    expect(sectionFrame).toContain('configuredMotion === "legacy"');
    expect(globalStyles).toContain("@media (prefers-reduced-motion: reduce)");
    expect(sectionFrame).toContain('!("IntersectionObserver" in window)');
  });
});
