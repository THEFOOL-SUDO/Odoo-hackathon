-- The server is the only data API. Browser roles have no access to this schema.
create schema if not exists firstgear;
revoke all on schema firstgear from public;
create table firstgear.records (
  seq bigint generated always as identity, id uuid primary key,
  kind text not null,
  body jsonb not null,
  updated_at timestamptz not null default now(),
  check (body->>'id'=id::text)
);
alter table firstgear.records enable row level security;
create unique index member_identity on firstgear.records ((body->>'uid')) where kind='people' and body->>'uid' is not null;
create unique index member_email on firstgear.records (lower(body->>'email')) where kind='people';
create unique index payment_ref on firstgear.records ((body->>'ref')) where kind='payments';
create unique index test_ref on firstgear.records ((body->>'reference')) where kind='lessons' and body->>'type'='RTO';
create table firstgear.audit(id bigint generated always as identity primary key, actor text, action text, target uuid, created_at timestamptz default now());
alter table firstgear.audit enable row level security;

