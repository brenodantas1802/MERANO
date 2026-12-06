"use client";

import { usePathname } from "next/navigation";

export const INSTAGRAM_URL = "https://www.instagram.com/merannoclothing/";

const TIP = "sans pointer-events-none absolute right-full mr-3 hidden -rotate-3 whitespace-nowrap rounded-full rounded-br-sm bg-[var(--ink)] px-4 py-2 text-[11px] uppercase tracking-[.12em] text-[var(--paper)] opacity-0 transition-opacity group-hover:opacity-100 md:block";

// On phones these pages need the bottom corner for their own buttons and fields.
const BUSY_ON_PHONES = ["/produto", "/carrinho", "/pagamento", "/pedido", "/conta", "/meu-fit", "/provador"];

// Floating Instagram button in the bottom-right corner, on phones and computers; none on phone pages busy with a form or
// the buy bar. The WhatsApp one under it went on 2026-12-06: the brand has no number of its own yet, and contact is by
// e-mail (lib/empresa).
export function InstagramButton() {
  const pathname = usePathname();
  // The Personalizador fills the whole screen with its own buttons (chat, cart, review), on phones and computers.
  if (pathname.startsWith("/admin") || pathname.startsWith("/personalizar-estampa")) return null;
  // Whole path segments: "/conta" is busy, "/contact" isn't.
  const busy = BUSY_ON_PHONES.some((page) => pathname === page || pathname.startsWith(`${page}/`));
  return <div className={`fixed bottom-[calc(1rem+env(safe-area-inset-bottom,0px))] right-4 z-[80] flex-col items-center gap-3 md:bottom-8 md:right-8 md:flex ${busy ? "hidden" : "flex"}`}>
    <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" aria-label="Seguir a Meranno no Instagram (@merannoclothing)" className="group relative flex h-11 w-11 items-center justify-center rounded-full md:h-12 md:w-12 bg-[radial-gradient(circle_at_30%_107%,#fdf497_0%,#fdf497_5%,#fd5949_45%,#d6249f_60%,#285AEB_90%)] text-white shadow-[0_10px_30px_-8px_rgba(0,0,0,.45)] transition-transform hover:scale-105">
      <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" aria-hidden><rect x="3" y="3" width="18" height="18" rx="5.2" /><circle cx="12" cy="12" r="4.1" /><circle cx="17.4" cy="6.6" r="1.05" fill="currentColor" stroke="none" /></svg>
      <span className={TIP}>@merannoclothing</span>
    </a>
  </div>;
}
