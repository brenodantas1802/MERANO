"use client";

import { animate, motion, useMotionValue, useReducedMotion, useSpring, useTransform, type MotionValue } from "motion/react";
import { useEffect, useState, type PointerEvent } from "react";
import type { ShirtStory } from "@/lib/shirt-stories";

const EASE_OUT = [0.22, 1, 0.36, 1] as const;

// A cut-out shirt in 3D: still, it leans toward the mouse, and when `story` changes the current shirt turns edge-on and
// the next one turns in. The next one is downloaded and decoded first (both sizes, whichever the screen picks) and swapped
// in while edge-on, so the turn never shows an empty stage with only the shadow (owners, 2026-12-05). `turn` and `sheen` (scroll-tied motion) are optional and no longer used on the home.
export function ShirtStage({ story, alt, sizes, className = "", turn, sheen, priority = false }: { story: ShirtStory; alt: string; sizes: string; className?: string; turn?: MotionValue<number>; sheen?: MotionValue<number>; priority?: boolean }) {
  const reduce = useReducedMotion() ?? false;
  const still = useMotionValue(0);
  const tiltX = useSpring(useMotionValue(0), { stiffness: 110, damping: 18 });
  const tiltY = useSpring(useMotionValue(0), { stiffness: 110, damping: 18 });
  const scrollTurn = turn ?? still;
  const flip = useMotionValue(0);
  const [shown, setShown] = useState(story);
  const rotateY = useTransform(() => (reduce ? 0 : scrollTurn.get()) + tiltY.get() + flip.get());

  useEffect(() => {
    if (story.id === shown.id) return;
    let cancelled = false;
    let running: { stop: () => void } | null = null;
    const turn = (to: number, duration: number, ease: "easeIn" | typeof EASE_OUT) => new Promise<void>((resolve) => { running = animate(flip, to, { duration, ease, onComplete: resolve }); });
    const { src, small, large } = story.cutout;
    const ready = Promise.all([small, large].map((width) => { const image = new Image(); image.src = `${src}-${width}.webp`; return image.decode().catch(() => undefined); }));
    (async () => {
      await ready;
      if (cancelled) return;
      if (reduce) { setShown(story); return; }
      await turn(90, 0.22, "easeIn");
      if (cancelled) return;
      setShown(story);
      flip.set(-90);
      await turn(0, 0.42, EASE_OUT);
    })();
    return () => { cancelled = true; running?.stop(); };
  }, [story, shown.id, flip, reduce]);

  // A turn cut short (a thumbnail clicked mid-turn) still ends facing front.
  useEffect(() => { if (story.id === shown.id && flip.get() !== 0) animate(flip, 0, { duration: 0.3, ease: EASE_OUT }); }, [story.id, shown.id, flip]);
  const sheenX = useTransform(() => `${(sheen?.get() ?? 0.5) * 120 - 60 + tiltY.get() * 4}%`);

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (reduce || event.pointerType !== "mouse") return;
    const rect = event.currentTarget.getBoundingClientRect();
    tiltY.set(((event.clientX - rect.left) / rect.width - 0.5) * 16);
    tiltX.set(-((event.clientY - rect.top) / rect.height - 0.5) * 10);
  };
  const onPointerLeave = () => { tiltX.set(0); tiltY.set(0); };
  const { src, small, large, ratio, studio } = shown.cutout;

  return (
    <div onPointerMove={onPointerMove} onPointerLeave={onPointerLeave} className="flex h-full w-full items-center justify-center [perspective:1600px]">
      <div className={`relative ${className}`}>
        {/* The shadow is the shirt's own outline, blurred once and kept flat under the turning shirt. As a filter inside the
            3D layer it came out square on iPhones and was redrawn on every scroll frame. */}
        {!studio && <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 translate-y-[45px] opacity-[.28] blur-[20px]" style={{ aspectRatio: `1 / ${ratio}` }}>
          <div className="h-full w-full bg-[rgb(32,28,23)]" style={{ WebkitMaskImage: `url(${src}-${small}.webp)`, maskImage: `url(${src}-${small}.webp)`, WebkitMaskSize: "100% 100%", maskSize: "100% 100%" }} />
        </div>}
        <motion.div style={{ rotateY, rotateX: tiltX, transformStyle: "preserve-3d" }} className="relative will-change-transform">
          <div className="relative" style={{ transformStyle: "preserve-3d" }}>
              {/* eslint-disable-next-line @next/next/no-img-element -- pre-sized photo derivatives; preserve their existing encoding */}
              <img
                src={`${src}-${small}.webp`}
                srcSet={`${src}-${small}.webp ${small}w, ${src}-${large}.webp ${large}w`}
                sizes={sizes}
                width={large}
                height={Math.round(large * ratio)}
                alt={alt}
                fetchPriority={priority ? "high" : undefined}
                decoding="async"
                className={`relative h-auto w-full ${studio ? "rounded-[24px]" : ""}`}
              />
              {/* Light gliding over the cotton, clipped to the shirt's outline (mouse screens only: on phones the blend inside
                  the 3D layer is costly and adds nothing to a scroll). */}
              {!studio && <div className="pointer-events-none absolute inset-0 overflow-hidden mix-blend-soft-light [@media(hover:none)]:hidden" style={{ WebkitMaskImage: `url(${src}-${small}.webp)`, maskImage: `url(${src}-${small}.webp)`, WebkitMaskSize: "100% 100%", maskSize: "100% 100%" }}>
                <motion.div style={{ x: sheenX }} className="absolute inset-y-0 -left-1/2 w-[200%] bg-[linear-gradient(105deg,transparent_38%,rgba(255,255,255,.5)_50%,transparent_62%)] will-change-transform" />
              </div>}
          </div>
        </motion.div>
        {!studio && <div className="mx-auto -mt-2 h-7 w-3/5 rounded-[50%] bg-[var(--terra-dark)]/25 blur-2xl" />}
      </div>
    </div>
  );
}
