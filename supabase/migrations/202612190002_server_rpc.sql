begin;
create function public.fg_snapshot() returns jsonb language sql security definer set search_path='' as $$
select jsonb_build_object('version',(select coalesce(max(id),0) from firstgear.audit),'rows',coalesce((select jsonb_agg(jsonb_build_object('kind',kind,'body',body) order by seq) from firstgear.records),'[]'::jsonb))
$$;
create function public.fg_commit(expected bigint, changes jsonb, actor_id text, operation text) returns boolean language plpgsql security definer set search_path='' as $$
declare r jsonb;
begin
 perform pg_advisory_xact_lock(419274);
 if expected <> (select coalesce(max(id),0) from firstgear.audit) then return false; end if;
 for r in select jsonb_array_elements(changes) loop
 insert into firstgear.records(id,kind,body) values((r->>'id')::uuid,r->>'kind',r->'body') on conflict(id) do update set body=excluded.body,updated_at=now();
 insert into firstgear.audit(actor,action,target) values(actor_id,operation,(r->>'id')::uuid);
 end loop;
 return true;
end $$;
revoke all on function public.fg_snapshot(),public.fg_commit(bigint,jsonb,text,text) from public,anon,authenticated;
grant execute on function public.fg_snapshot(),public.fg_commit(bigint,jsonb,text,text) to service_role;
commit;
