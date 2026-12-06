// Shared by the cookie banner and the coupon popup, so the two never open at the same time.

// The first-purchase coupon popup is off (owners, 2026-12-06: "não quero que tenha esse negócio por enquanto"). It
// opened for every new visitor even with no welcome coupon, only asking for the e-mail. true brings it back as it was
// (components/first-purchase-popup, rendered in app/layout); the coupons themselves still work at checkout.
export const POPUP_PRIMEIRA_COMPRA = false;
export const CLARITY_ID = process.env.NEXT_PUBLIC_CLARITY_ID && /^[a-z0-9]{6,20}$/i.test(process.env.NEXT_PUBLIC_CLARITY_ID) ? process.env.NEXT_PUBLIC_CLARITY_ID : null;
export const CHAVE_CONSENTIMENTO = "meranno-consentimento-analise";
export const EVENTO_CONSENTIMENTO = "meranno-consentimento-decidido";

export function lerConsentimento(): "sim" | "nao" | null {
  try {
    const valor = window.localStorage.getItem(CHAVE_CONSENTIMENTO);
    return valor === "sim" || valor === "nao" ? valor : null;
  } catch {
    return null;
  }
}

// True while the cookie banner is on screen waiting for an answer.
export const avisoDeCookiesPendente = () => CLARITY_ID !== null && lerConsentimento() === null;
