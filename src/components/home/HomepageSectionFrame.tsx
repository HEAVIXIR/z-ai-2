"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { getHomepageSectionSpacingStyle } from "@/lib/homepage-spacing";

type Design = {
  backgroundColor?: string;
  textColor?: string;
  headingColor?: string;
  accentColor?: string;
  paddingTop?: string;
  paddingBottom?: string;
  contentMaxWidth?: string;
  baseFontSize?: string;
  headingFontSize?: string;
  fontFamily?: string;
  textAlign?: "right" | "center" | "left";
  animation?: "legacy" | "none" | "fade" | "slide-up" | "zoom" | "float";
  animationDurationMs?: number;
  animationDelayMs?: number;
  columns?: number;
  cardGap?: string;
  imageRadius?: string;
};

const DEFAULT_MOTION: Record<string, "rise" | "soft" | "clip" | "depth" | "none"> = {
  hero: "none",
  categories: "rise",
  "hot-searches": "clip",
  stats: "soft",
  recommendations: "depth",
  "verified-machines": "none",
  "featured-machines": "none",
  "active-requests": "rise",
  "exclusive-sale": "none",
  services: "clip",
  "latest-ads": "soft",
  sell7: "depth",
  "why-us": "rise",
  brands: "none",
  "trusted-brands": "none",
  knowledge: "clip",
  cta: "depth",
};

function safeColor(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const v = value.trim();
  return /^(#[0-9a-fA-F]{3,8}|rgba?\([\d\s.,%]+\)|hsla?\([\d\s.,%deg]+\)|transparent)$/.test(v) ? v : undefined;
}
function safeLength(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const v = value.trim();
  return /^(0|\d+(?:\.\d+)?(?:px|rem|em|vw|vh|%))$/.test(v) ? v : undefined;
}
function readDesign(config: unknown): Design {
  try {
    const parsed = typeof config === "string" ? JSON.parse(config) : config;
    return parsed && typeof parsed === "object" && parsed.design && typeof parsed.design === "object"
      ? parsed.design as Design
      : {};
  } catch {
    return {};
  }
}

export default function HomepageSectionFrame({
  sectionKey,
  config,
  children,
}: {
  sectionKey: string;
  config?: string | null;
  children: ReactNode;
}) {
  const d = readDesign(config);
  const configuredMotion = typeof d.animation === "string" ? d.animation : undefined;
  // Preserve every explicit legacy/admin-selected preset exactly; only sections
  // with no saved motion setting receive the new scroll-reveal defaults.
  const motionPreset = configuredMotion
    ? configuredMotion === "legacy" ? "none" : configuredMotion
    : DEFAULT_MOTION[sectionKey] ?? "rise";
  const frameRef = useRef<HTMLDivElement>(null);
  const [motionReady, setMotionReady] = useState(false);
  const [motionVisible, setMotionVisible] = useState(false);

  useEffect(() => {
    const element = frameRef.current;
    if (!element || motionPreset === "none") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) {
      setMotionReady(true);
      setMotionVisible(true);
      return;
    }

    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setMotionVisible(true);
        observer.disconnect();
      }
    }, { threshold: 0.12, rootMargin: "0px 0px -7% 0px" });

    setMotionReady(true);
    observer.observe(element);
    return () => observer.disconnect();
  }, [motionPreset]);

  const duration = Number.isFinite(d.animationDurationMs) ? Math.min(1400, Math.max(350, Number(d.animationDurationMs))) : 760;
  const delay = Number.isFinite(d.animationDelayMs) ? Math.min(600, Math.max(0, Number(d.animationDelayMs))) : 0;
  const columns = Number.isInteger(d.columns) ? Math.min(6, Math.max(1, Number(d.columns))) : undefined;
  const style = {
    backgroundColor: safeColor(d.backgroundColor),
    color: safeColor(d.textColor),
    ...getHomepageSectionSpacingStyle(config),
    fontSize: safeLength(d.baseFontSize),
    fontFamily: d.fontFamily && ["inherit", "Vazirmatn, sans-serif", "Arial, sans-serif", "Inter, sans-serif"].includes(d.fontFamily) ? d.fontFamily : undefined,
    textAlign: d.textAlign,
    ["--hp-heading-color" as string]: safeColor(d.headingColor),
    ["--hp-accent-color" as string]: safeColor(d.accentColor),
    ["--hp-heading-size" as string]: safeLength(d.headingFontSize),
    ["--hp-content-max-width" as string]: safeLength(d.contentMaxWidth),
    ["--hp-card-columns" as string]: columns ? String(columns) : undefined,
    ["--hp-card-gap" as string]: safeLength(d.cardGap),
    ["--hp-image-radius" as string]: safeLength(d.imageRadius),
    ["--hp-motion-duration" as string]: `${duration}ms`,
    ["--hp-motion-delay" as string]: `${delay}ms`,
  } as CSSProperties;

  return (
    <div
      ref={frameRef}
      className={`hp-section-frame hp-section-motion-${motionPreset}`}
      data-homepage-section={sectionKey}
      data-motion-ready={motionReady ? "true" : "false"}
      data-motion-visible={motionVisible ? "true" : "false"}
      style={style}
    >
      {children}
    </div>
  );
}
