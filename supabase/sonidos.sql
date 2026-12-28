-- Permite subir los sonidos de botones (WAV) junto al diseño. Se puede ejecutar más de una vez.
update storage.buckets set allowed_mime_types = array['image/webp', 'image/png', 'video/mp4', 'video/webm', 'audio/wav'] where id = 'disenos';
drop policy if exists diseno_subir on storage.objects;
drop policy if exists diseno_cambiar on storage.objects;
create policy diseno_subir on storage.objects for insert to authenticated
    with check (bucket_id = 'disenos' and name in (auth.uid()::text || '/fondo', auth.uid()::text || '/boton', auth.uid()::text || '/logo', auth.uid()::text || '/video', auth.uid()::text || '/sonido', auth.uid()::text || '/sonidojugar'));
create policy diseno_cambiar on storage.objects for update to authenticated
    using (bucket_id = 'disenos' and split_part(name, '/', 1) = auth.uid()::text)
    with check (bucket_id = 'disenos' and name in (auth.uid()::text || '/fondo', auth.uid()::text || '/boton', auth.uid()::text || '/logo', auth.uid()::text || '/video', auth.uid()::text || '/sonido', auth.uid()::text || '/sonidojugar'));
