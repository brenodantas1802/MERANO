-- Estoque automático (2026-12-14). NÃO APLICADA: aplicar só com o "sim" do Breno (SQL Editor do Supabase).
-- Cada mudança do estoque é uma linha; o saldo é a soma. Só o servidor (chave secreta) lê e escreve: RLS ligado, sem políticas.
-- "chave" única impede contar duas vezes (pedido:<id>:<n>, contagem:..., ajuste:<uuid>).
create table if not exists public.estoque_movimentos (
  id bigint generated always as identity primary key,
  chave text not null unique,
  peca text not null,
  tamanho text not null check (tamanho in ('P', 'M', 'G', 'GG')),
  quantidade integer not null check (quantidade <> 0),
  tipo text not null check (tipo in ('contagem', 'venda', 'cancelamento', 'devolucao', 'producao', 'perda', 'ajuste')),
  motivo text,
  pedido_id uuid references public.pedidos(id) on delete set null,
  pedido_numero text,
  responsavel text,
  criado_em timestamptz not null default now()
);
create index if not exists estoque_movimentos_pedido on public.estoque_movimentos (pedido_id);
create index if not exists estoque_movimentos_peca on public.estoque_movimentos (peca, tamanho);
alter table public.estoque_movimentos enable row level security;

-- Ponto de partida: a contagem física de 13/12/2026, 03:07 (46 camisetas, personalizadas fora, GG zerado).
-- Nenhum pedido foi pago depois dela até 14/12 (o último, MR-EKUJRG, em 10/12): nada a lançar além disso.
insert into public.estoque_movimentos (chave, peca, tamanho, quantidade, tipo, motivo, responsavel, criado_em) values
  ('contagem:2026-12-13:arancia:P', 'arancia', 'P', 3, 'contagem', 'Contagem física de 13/12/2026, 03:07', 'Breno', '2026-12-13T06:07:00Z'),
  ('contagem:2026-12-13:arancia:M', 'arancia', 'M', 2, 'contagem', 'Contagem física de 13/12/2026, 03:07', 'Breno', '2026-12-13T06:07:00Z'),
  ('contagem:2026-12-13:arancia:G', 'arancia', 'G', 5, 'contagem', 'Contagem física de 13/12/2026, 03:07', 'Breno', '2026-12-13T06:07:00Z'),
  ('contagem:2026-12-13:riviera:P', 'riviera', 'P', 3, 'contagem', 'Contagem física de 13/12/2026, 03:07', 'Breno', '2026-12-13T06:07:00Z'),
  ('contagem:2026-12-13:riviera:M', 'riviera', 'M', 4, 'contagem', 'Contagem física de 13/12/2026, 03:07', 'Breno', '2026-12-13T06:07:00Z'),
  ('contagem:2026-12-13:riviera:G', 'riviera', 'G', 4, 'contagem', 'Contagem física de 13/12/2026, 03:07', 'Breno', '2026-12-13T06:07:00Z'),
  ('contagem:2026-12-13:why-not:P', 'why-not', 'P', 3, 'contagem', 'Contagem física de 13/12/2026, 03:07', 'Breno', '2026-12-13T06:07:00Z'),
  ('contagem:2026-12-13:why-not:M', 'why-not', 'M', 4, 'contagem', 'Contagem física de 13/12/2026, 03:07', 'Breno', '2026-12-13T06:07:00Z'),
  ('contagem:2026-12-13:why-not:G', 'why-not', 'G', 2, 'contagem', 'Contagem física de 13/12/2026, 03:07', 'Breno', '2026-12-13T06:07:00Z'),
  ('contagem:2026-12-13:amore-white:P', 'amore-white', 'P', 1, 'contagem', 'Contagem física de 13/12/2026, 03:07', 'Breno', '2026-12-13T06:07:00Z'),
  ('contagem:2026-12-13:amore-white:M', 'amore-white', 'M', 3, 'contagem', 'Contagem física de 13/12/2026, 03:07', 'Breno', '2026-12-13T06:07:00Z'),
  ('contagem:2026-12-13:amore-white:G', 'amore-white', 'G', 3, 'contagem', 'Contagem física de 13/12/2026, 03:07', 'Breno', '2026-12-13T06:07:00Z'),
  ('contagem:2026-12-13:amore-black:P', 'amore-black', 'P', 3, 'contagem', 'Contagem física de 13/12/2026, 03:07', 'Breno', '2026-12-13T06:07:00Z'),
  ('contagem:2026-12-13:amore-black:M', 'amore-black', 'M', 3, 'contagem', 'Contagem física de 13/12/2026, 03:07', 'Breno', '2026-12-13T06:07:00Z'),
  ('contagem:2026-12-13:amore-black:G', 'amore-black', 'G', 3, 'contagem', 'Contagem física de 13/12/2026, 03:07', 'Breno', '2026-12-13T06:07:00Z')
on conflict (chave) do nothing;
