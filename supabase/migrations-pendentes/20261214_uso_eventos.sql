-- Usage of Meranno Fit and the Personalizador (owners, 2026-12-14). One row per visitor, tool, event and day: counts
-- people, not clicks. No measurements or personal data; owners are not recorded. Written only by /api/uso (secret key).
create table if not exists public.uso_eventos (
  id bigserial primary key,
  criado_em timestamptz not null default now(),
  dia date not null default (now() at time zone 'America/Sao_Paulo')::date,
  visitante text not null check (length(visitante) between 8 and 64),
  ferramenta text not null check (ferramenta in ('fit','personalizador','pedido')),
  evento text not null check (length(evento) <= 32),
  origem text check (length(origem) <= 32),
  dados jsonb,
  unique (visitante, ferramenta, evento, dia)
);
alter table public.uso_eventos enable row level security;
