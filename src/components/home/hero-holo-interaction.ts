import type { PointerEvent } from "react";

/** Update the restrained Holo-card highlight from a fine pointer position. */
export function updateHeroHoloPointer(event: PointerEvent<HTMLElement>): void {
  if (event.pointerType === "touch") return;

  const bounds = event.currentTarget.getBoundingClientRect();
  if (bounds.width <= 0 || bounds.height <= 0) return;

  const x = Math.max(0, Math.min(100, ((event.clientX - bounds.left) / bounds.width) * 100));
  const y = Math.max(0, Math.min(100, ((event.clientY - bounds.top) / bounds.height) * 100));
  const rotateX = ((50 - y) / 50) * 2.2;
  const rotateY = ((x - 50) / 50) * 2.2;

  event.currentTarget.style.setProperty("--holo-x", `${x.toFixed(2)}%`);
  event.currentTarget.style.setProperty("--holo-y", `${y.toFixed(2)}%`);
  event.currentTarget.style.setProperty("--holo-rotate-x", `${rotateX.toFixed(2)}deg`);
  event.currentTarget.style.setProperty("--holo-rotate-y", `${rotateY.toFixed(2)}deg`);
}

export function resetHeroHoloPointer(event: PointerEvent<HTMLElement>): void {
  event.currentTarget.style.setProperty("--holo-x", "50%");
  event.currentTarget.style.setProperty("--holo-y", "50%");
  event.currentTarget.style.setProperty("--holo-rotate-x", "0deg");
  event.currentTarget.style.setProperty("--holo-rotate-y", "0deg");
}
