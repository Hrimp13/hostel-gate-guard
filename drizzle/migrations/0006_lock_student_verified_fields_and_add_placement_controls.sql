REVOKE UPDATE ON public.students FROM authenticated;
GRANT UPDATE (photo_url) ON public.students TO authenticated;

CREATE OR REPLACE FUNCTION public.hpms_update_my_photo(_photo_url text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
  IF coalesce(trim(_photo_url), '') = '' OR split_part(_photo_url, '/', 1) <> auth.uid()::text THEN
    RAISE EXCEPTION 'Invalid photograph path';
  END IF;
  UPDATE students SET photo_url = _photo_url WHERE user_id = auth.uid();
  IF NOT FOUND THEN RAISE EXCEPTION 'Student record not found'; END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.hpms_update_student_placement(_student uuid, _block uuid, _room uuid, _year integer, _photo_url text DEFAULT NULL)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  selected_floor integer;
BEGIN
  IF NOT public.has_role(auth.uid(), 'chief_warden') THEN RAISE EXCEPTION 'Chief Warden only'; END IF;
  IF _year < 1 OR _year > 6 THEN RAISE EXCEPTION 'Year must be between 1 and 6'; END IF;
  SELECT floor INTO selected_floor FROM rooms WHERE id = _room AND block_id = _block;
  IF selected_floor IS NULL THEN RAISE EXCEPTION 'The selected room does not belong to this block'; END IF;
  UPDATE students
  SET block_id = _block, room_id = _room, floor = selected_floor, year = _year,
      photo_url = coalesce(nullif(trim(_photo_url), ''), photo_url)
  WHERE id = _student;
  IF NOT FOUND THEN RAISE EXCEPTION 'Student record not found'; END IF;
  INSERT INTO audit_logs(actor_user_id, action, entity_type, entity_id, metadata)
  VALUES (auth.uid(), 'student.placement_updated', 'student', _student,
    jsonb_build_object('block_id', _block, 'room_id', _room, 'year', _year, 'photo_updated', _photo_url IS NOT NULL));
END;
$$;

GRANT EXECUTE ON FUNCTION public.hpms_update_my_photo(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.hpms_update_student_placement(uuid, uuid, uuid, integer, text) TO authenticated;
REVOKE EXECUTE ON FUNCTION public.hpms_update_my_photo(text) FROM anon;
REVOKE EXECUTE ON FUNCTION public.hpms_update_student_placement(uuid, uuid, uuid, integer, text) FROM anon;

CREATE POLICY "Chief wardens upload student photos"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'student-photos' AND public.has_role(auth.uid(), 'chief_warden'));

CREATE POLICY "Chief wardens update student photos"
ON storage.objects FOR UPDATE TO authenticated
USING (bucket_id = 'student-photos' AND public.has_role(auth.uid(), 'chief_warden'))
WITH CHECK (bucket_id = 'student-photos' AND public.has_role(auth.uid(), 'chief_warden'));

CREATE OR REPLACE FUNCTION public.hpms_cw_overview()
RETURNS jsonb
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF NOT has_role(auth.uid(),'chief_warden') THEN RAISE EXCEPTION 'Chief Warden only'; END IF;
  RETURN jsonb_build_object(
    'students',(SELECT count(*) FROM students),'wardens',(SELECT count(*) FROM wardens),'security',(SELECT count(*) FROM watchmen),
    'outside',(SELECT count(*) FROM permission_requests WHERE status='outside'),
    'pending',(SELECT count(*) FROM permission_requests WHERE status='pending'),
    'late_today',(SELECT count(*) FROM permission_requests WHERE status='late_return' AND completed_at::date=current_date),
    'scans_today',(SELECT count(*) FROM scan_logs WHERE scanned_at::date=current_date),
    'student_list',(SELECT coalesce(jsonb_agg(jsonb_build_object('id',s.id,'user_id',s.user_id,'full_name',s.full_name,'usn',s.usn,'email',s.email,'mobile',s.mobile,'branch',s.branch,'year',s.year,'block_id',s.block_id,'block',b.name,'room_id',s.room_id,'room',rm.room_number,'late_count',s.late_count,'photo_url',s.photo_url,'username',p.username) ORDER BY s.usn),'[]')
      FROM students s LEFT JOIN hostel_blocks b ON b.id=s.block_id LEFT JOIN rooms rm ON rm.id=s.room_id LEFT JOIN profiles p ON p.id=s.user_id),
    'warden_list',(SELECT coalesce(jsonb_agg(jsonb_build_object('id',w.id,'full_name',w.full_name,'email',w.email,'phone',w.phone,'status',w.status,'username',p.username,'blocks',(SELECT string_agg(b.name,', ') FROM warden_blocks wb JOIN hostel_blocks b ON b.id=wb.block_id WHERE wb.warden_id=w.id)) ORDER BY p.username),'[]') FROM wardens w LEFT JOIN profiles p ON p.id=w.user_id),
    'security_list',(SELECT coalesce(jsonb_agg(jsonb_build_object('id',m.id,'full_name',m.full_name,'phone',m.phone,'status',m.status,'username',p.username) ORDER BY p.username),'[]') FROM watchmen m LEFT JOIN profiles p ON p.id=m.user_id),
    'requests',(SELECT coalesce(jsonb_agg(hpms_request_json(x.id) ORDER BY x.created_at DESC),'[]') FROM (SELECT id,created_at FROM permission_requests ORDER BY created_at DESC LIMIT 200) x),
    'audit',(SELECT coalesce(jsonb_agg(jsonb_build_object('action',a.action,'created_at',a.created_at,'actor',p.full_name,'metadata',a.metadata) ORDER BY a.created_at DESC),'[]') FROM (SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 100) a LEFT JOIN profiles p ON p.id=a.actor_user_id),
    'sms',(SELECT coalesce(jsonb_agg(jsonb_build_object('title',n.title,'message',n.message,'created_at',n.created_at) ORDER BY n.created_at DESC),'[]') FROM (SELECT * FROM notifications WHERE notification_type='sms' ORDER BY created_at DESC LIMIT 50) n)
  );
END;
$$;