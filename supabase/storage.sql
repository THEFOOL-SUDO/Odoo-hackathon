insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('firstgear-private','firstgear-private',false,2097152,array['image/png','image/jpeg','application/pdf'])
on conflict(id) do update set public=false;
