import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";

const read = (file: string) => fs.readFileSync(path.resolve(process.cwd(), file), "utf8");

describe("homepage motion performance and behavior", () => {
  const frame = read("src/components/home/HomepageSectionFrame.tsx");
  const observer = read("src/components/home/HomepageMotionObserver.tsx");
  const page = read("src/app/page.tsx");
  const styles = read("src/app/globals.css");
  const classicHero = read("src/components/home/Hero.tsx");
  const cinematicHero = read("src/components/home/CinematicIndustrialHero.tsx");
  const holoCard = read("src/components/home/HeroHoloCard.tsx");

  it("keeps section wrappers server-rendered and mounts one shared observer", () => {
    expect(frame).not.toContain('"use client"');
    expect(page.match(/<HomepageMotionObserver\s*\/>/g)).toHaveLength(1);
    expect(observer.match(/new IntersectionObserver/g)).toHaveLength(1);
    expect(observer).toContain('querySelectorAll<HTMLElement>("[data-homepage-motion]")');
  });

  it("uses varied defaults while preserving explicit admin motion and the fixed sale section", () => {
    expect(frame).toContain('"exclusive-sale": "none"');
    expect(frame).toContain('configuredAnimation === "legacy"');
    expect(frame).toContain('configuredAnimation\n    ?');
    expect(frame).toContain('sectionMotion[sectionKey] ?? "rise"');
    expect(styles).toContain(".hp-section-motion-rise[data-motion-ready=\"true\"][data-motion-visible=\"false\"]");
    expect(styles).toContain(".hp-section-motion-depth[data-motion-ready=\"true\"][data-motion-visible=\"true\"]");
  });

  it("keeps content visible without IntersectionObserver and honors reduced motion", () => {
    expect(observer).toContain('typeof IntersectionObserver === "undefined"');
    expect(observer).toContain('window.matchMedia("(prefers-reduced-motion: reduce)")');
    expect(observer).toContain("section.dataset.motionVisible = \"true\"");
    expect(styles).toContain("@media (prefers-reduced-motion: reduce)");
  });

  it("applies the holo treatment to both Hero renderers and keeps client-side routing", () => {
    expect(classicHero).toContain("<HeroHoloCard");
    expect(classicHero.match(/<HeroHoloCard/g)?.length).toBe(2);
    expect(cinematicHero).toContain("<HeroHoloCard");
    expect(holoCard).toContain('import Link from "next/link"');
    expect(holoCard).toContain('className={`hero-holo-card ${className}`}');
    expect(styles).toContain(".hero-holo-card::before");
    expect(styles).toContain(".hero-holo-card::after");
  });
});
