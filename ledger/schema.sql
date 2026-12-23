-- Selo seal log. Run once in the Neon SQL editor, then paste the output of: node ledger/seed.js
--
-- Both tables only grow. The triggers stop mistakes and anyone using the site's own database role.
-- They do not stop the database owner, who can drop them. That is what the outside witness is for.

create table seal_pages (
  idx bigint primary key,
  page text not null check (page ~ '^\d{4}-\d{2}-\d{2}\|[^|[:cntrl:]]{1,200}\|[1-9]\d{0,6}\|[1-9]\d{0,6}\|[0-9a-f]{64}$')
);

create table seal_heads (
  n bigint primary key,
  size bigint not null check (size > 0),
  signed_at bigint not null,
  note text not null check (length(note) <= 16384 and split_part(note, E'\n', 2) = size::text)
);

create function seal_append_only() returns trigger language plpgsql as $$
begin
  raise exception 'the seal log is append-only';
end $$;

create function seal_page_goes_last() returns trigger language plpgsql as $$
begin
  if new.idx <> (select coalesce(max(idx), -1) + 1 from seal_pages) then
    raise exception 'a page can only be added at the end of the seal log';
  end if;
  return new;
end $$;

create function seal_head_goes_last() returns trigger language plpgsql as $$
declare
  last seal_heads%rowtype;
begin
  select * into last from seal_heads order by n desc limit 1;
  if new.n <> coalesce(last.n, -1) + 1 or new.size < coalesce(last.size, 1) or new.signed_at <= coalesce(last.signed_at, 0) then
    raise exception 'a new head must be later than the last one and cover at least as many pages';
  end if;
  if new.size > (select count(*) from seal_pages) then
    raise exception 'a head cannot cover pages that are not in the seal log';
  end if;
  return new;
end $$;

create trigger seal_pages_keep before update or delete or truncate on seal_pages for each statement execute function seal_append_only();
create trigger seal_heads_keep before update or delete or truncate on seal_heads for each statement execute function seal_append_only();
create trigger seal_pages_order before insert on seal_pages for each row execute function seal_page_goes_last();
create trigger seal_heads_order before insert on seal_heads for each row execute function seal_head_goes_last();

-- Row-level security: anyone the site connects as may read and add, and there is no rule that allows a change.
alter table seal_pages enable row level security;
alter table seal_heads enable row level security;
create policy seal_pages_read on seal_pages for select using (true);
create policy seal_pages_add on seal_pages for insert with check (true);
create policy seal_heads_read on seal_heads for select using (true);
create policy seal_heads_add on seal_heads for insert with check (true);

-- Then give the site's role only what it needs, using its real name:
--   grant select, insert on seal_pages, seal_heads to your_site_role;
