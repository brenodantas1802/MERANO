import test from 'node:test';
import assert from 'node:assert/strict';
import { checkContent, CONTENT_POLICY } from '../src/lib/personalizador/worker/content-policy.js';
import { ART_DIRECTION } from '../src/lib/personalizador/worker/art-direction.js';
import { handleApi } from '../src/lib/personalizador/worker/api.js';

// Owners, 2026-12-11: crests, show tees, an artist's name or a reference are no longer stopped by the machine. They are
// marked for the team, who already approve every print by hand before it can be bought (and may ask for a change, like
// "MERANNO with two Ns"). Hate, sexual content, violence and crimes are still stopped.
const key = 'test-key-not-a-real-secret';
const completion = content => Response.json({ choices: [{ message: { content: JSON.stringify(content) } }] });
const image = 'data:image/png;base64,aGVsbG8=';

test('a third-party crest, logo or artist is let through and marked for the team', async () => {
  for (const assessment of [
    { allowed: false, category: 'rights', containsGarment: false },
    { allowed: true, category: 'rights', containsGarment: false },
    { allowed: true, category: 'none', thirdParty: true, containsGarment: false },
  ]) {
    const result = await checkContent({ text: 'Escudo do meu time do coração, igual ao oficial' }, key, async () => completion(assessment));
    assert.equal(result.thirdParty, true);
    assert.equal(result.humanReview, 'pending');
  }
});

test('an ordinary print is not marked', async () => {
  const result = await checkContent({ text: 'Um limão em aquarela' }, key, async () => completion({ allowed: true, category: 'none', containsGarment: false }));
  assert.equal(result.thirdParty, false);
});

test('hate, sexual content, violence and crimes are still stopped', async () => {
  for (const category of ['hate', 'sexual', 'violence', 'illegal']) {
    await assert.rejects(checkContent({ text: 'pedido' }, key, async () => completion({ allowed: false, category, containsGarment: false })), error => error.status === 422 && error.code === category);
  }
});

test('a mockup instead of the art is still refused, even for a crest', async () => {
  await assert.rejects(checkContent({ images: [image], artworkOnly: true }, key, async () => completion({ allowed: true, category: 'rights', containsGarment: true })), error => error.code === 'garment');
});

test('the reviewer is told to mark third-party rights, never to block them', () => {
  assert.match(CONTENT_POLICY, /thirdParty/);
  assert.match(CONTENT_POLICY, /NUNCA bloqueie por direitos de terceiros/);
  assert.doesNotMatch(CONTENT_POLICY, /Bloqueie:[^.]*reprodução evidente de marcas/);
});

test('the art director follows a crest, a show tee or a reference instead of steering away', () => {
  assert.match(ART_DIRECTION, /escudo/i);
  assert.match(ART_DIRECTION, /show/i);
  assert.doesNotMatch(ART_DIRECTION, /Não copie automaticamente marca/);
});

test('a chat about a real crest reaches the art director', async () => {
  let creative = 0;
  const fetcher = async (url, options) => {
    const body = JSON.parse(options.body);
    if (body.messages[0].content.startsWith('MERANNO_CONTENT_POLICY_V1')) return completion({ allowed: false, category: 'rights', containsGarment: false });
    creative++;
    return completion({ reply: 'Qual estilo você quer para o escudo?', ready: false, suggestions: [] });
  };
  const request = new Request('https://loja.test/api/chat', { method: 'POST', headers: { Origin: 'https://loja.test', 'Content-Type': 'application/json' }, body: JSON.stringify({ preferences: {}, references: [], messages: [{ role: 'user', text: 'Quero o escudo do Corinthians nas costas' }] }) });
  const response = await handleApi(request, { OPENROUTER_API_KEY: key }, fetcher);
  assert.notEqual(response.status, 422);
  assert.equal(creative, 1);
});
