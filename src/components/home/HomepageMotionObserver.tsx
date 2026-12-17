"use client";

import { useEffect } from "react";

/**
 * One observer handles every homepage section. The section wrappers stay Server
 * Components, so adding motion does not hydrate 17 independent React islands.
 */
export default function HomepageMotionObserver() {
  useEffect(() => {
    const sections = Array.from(
      document.querySelectorAll<HTMLElement>("[data-homepage-motion]"),
    );
    if (sections.length === 0) return;

    const revealAll = () => {
      for (const section of sections) {
        section.dataset.motionReady = "true";
        section.dataset.motionVisible = "true";
      }
    };

    if (
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      typeof IntersectionObserver === "undefined"
    ) {
      revealAll();
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const section = entry.target as HTMLElement;
          section.dataset.motionVisible = "true";
          observer.unobserve(section);
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -7% 0px" },
    );

    for (const section of sections) {
      section.dataset.motionReady = "true";
      section.dataset.motionVisible = "false";
      observer.observe(section);
    }

    return () => observer.disconnect();
  }, []);

  return null;
}
