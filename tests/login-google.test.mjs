import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// The Google sign-in on the site itself (2026-12-11): Google's screen must name merannoclothing.com.br, not Supabase.
const fonte = readFileSync(new URL("../src/components/auth-buttons.tsx", import.meta.url), "utf8");

test("o botão do Google no site está ligado, com o cliente do projeto MERANNO login", () => {
  assert.match(fonte, /export const GOOGLE_NO_SITE = true;/);
  assert.match(fonte, /const GOOGLE_CLIENT_ID = "43502463004-ap2njo76thpcff327t22pe84hej4rqos\.apps\.googleusercontent\.com";/);
});

test("se o Supabase recusar o token do Google, volta para o botão antigo em vez de travar o cliente", () => {
  const callback = fonte.slice(fonte.indexOf("await createClient().auth.signInWithIdToken"), fonte.indexOf("window.location.assign"));
  assert.match(callback, /if \(error\) \{[^}]*quandoFalhar\(/);
});

test("o botão antigo continua existindo como reserva", () => {
  assert.match(fonte, /signInWithOAuth\(\{ provider: "google"/);
});
