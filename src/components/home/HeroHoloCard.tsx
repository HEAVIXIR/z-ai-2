"use client";

import Link from "next/link";
import type { CSSProperties, PointerEvent, ReactNode } from "react";

type Props = {
  href?: string;
  prefetch?: boolean;
  className: string;
  title?: string;
  style?: CSSProperties;
  children: ReactNode;
};

function updatePointer(event: PointerEvent<HTMLElement>) {
  if (event.pointerType === "touch") return;
  const bounds = event.currentTarget.getBoundingClientRect();
  if (bounds.width <= 0 || bounds.height <= 0) return;
  const x = Math.max(0, Math.min(100, ((event.clientX - bounds.left) / bounds.width) * 100));
  const y = Math.max(0, Math.min(100, ((event.clientY - bounds.top) / bounds.height) * 100));
  event.currentTarget.style.setProperty("--holo-x", `${x.toFixed(2)}%`);
  event.currentTarget.style.setProperty("--holo-y", `${y.toFixed(2)}%`);
  event.currentTarget.style.setProperty("--holo-rotate-x", `${(((50 - y) / 50) * 2.2).toFixed(2)}deg`);
  event.currentTarget.style.setProperty("--holo-rotate-y", `${(((x - 50) / 50) * 2.2).toFixed(2)}deg`);
}

function resetPointer(event: PointerEvent<HTMLElement>) {
  event.currentTarget.style.setProperty("--holo-x", "50%");
  event.currentTarget.style.setProperty("--holo-y", "50%");
  event.currentTarget.style.setProperty("--holo-rotate-x", "0deg");
  event.currentTarget.style.setProperty("--holo-rotate-y", "0deg");
}

export default function HeroHoloCard({
  href,
  prefetch = false,
  className,
  title,
  style,
  children,
}: Props) {
  const interaction = {
    onPointerMove: updatePointer,
    onPointerLeave: resetPointer,
    style,
    title,
  };

  if (href) {
    return (
      <Link href={href} prefetch={prefetch} className={`hero-holo-card ${className}`} {...interaction}>
        {children}
      </Link>
    );
  }

  return (
    <div className={`hero-holo-card ${className}`} {...interaction}>
      {children}
    </div>
  );
}
