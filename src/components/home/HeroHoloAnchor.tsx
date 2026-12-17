"use client";

import type { ReactNode } from "react";
import { resetHeroHoloPointer, updateHeroHoloPointer } from "./hero-holo-interaction";

export default function HeroHoloAnchor({
  href,
  className,
  children,
}: {
  href: string;
  className: string;
  children: ReactNode;
}) {
  return (
    <a
      href={href}
      className={`hero-holo-card ${className}`}
      onPointerMove={updateHeroHoloPointer}
      onPointerLeave={resetHeroHoloPointer}
    >
      {children}
    </a>
  );
}
