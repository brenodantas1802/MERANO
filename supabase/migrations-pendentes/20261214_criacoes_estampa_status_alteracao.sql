-- Personalizador, tela de aprovação (2026-12-14): novo status "alteracao" (Pedir alteração) em criacoes_estampa.
-- NÃO APLICADA. Aplicar no Supabase só com o "sim" do Breno (SQL Editor ou supabase db push).
-- O motivo e o histórico ficam em ficha.revisao (motivoEquipe, historico): JSON que já existe, sem coluna nova.
-- Funciona se o status for texto com CHECK ou um tipo enum; os status de hoje continuam valendo.
do $$
declare
  tipo text;
  r record;
begin
  select udt_name into tipo from information_schema.columns
   where table_schema = 'public' and table_name = 'criacoes_estampa' and column_name = 'status';
  if tipo is null then
    raise exception 'criacoes_estampa.status não encontrado';
  end if;
  if tipo not in ('text', 'varchar', 'bpchar') then
    execute format('alter type public.%I add value if not exists %L', tipo, 'alteracao');
  else
    for r in select conname from pg_constraint
              where conrelid = 'public.criacoes_estampa'::regclass and contype = 'c'
                and pg_get_constraintdef(oid) ilike '%status%' loop
      execute format('alter table public.criacoes_estampa drop constraint %I', r.conname);
    end loop;
    alter table public.criacoes_estampa add constraint criacoes_estampa_status_check
      check (status in ('em_validacao', 'aprovada', 'recusada', 'alteracao', 'no_carrinho', 'pedida', 'em_producao', 'entregue', 'cancelada'));
  end if;
end $$;
