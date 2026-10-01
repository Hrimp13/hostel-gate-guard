ALTER TABLE public.permission_requests ADD COLUMN IF NOT EXISTS preferred_warden_id uuid REFERENCES public.wardens(id) ON DELETE SET NULL;

CREATE OR REPLACE FUNCTION public.hpms_can_manage_request(_req uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  select exists(select 1 from permission_requests r where r.id=_req and (
    hpms_can_manage_student(r.student_id)
    or exists(select 1 from wardens w where w.id=r.preferred_warden_id and w.user_id=auth.uid())))
$$;

CREATE OR REPLACE FUNCTION public.hpms_submit_permission(_type permission_type, _destination text, _reason text, _out_at timestamp with time zone, _return_at timestamp with time zone, _contact text, _warden uuid)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $function$
declare s students; rid uuid; w record;
begin
  select * into s from students where user_id=auth.uid();
  if s.id is null then raise exception 'Only students can submit requests'; end if;
  if coalesce(trim(_destination),'')='' or coalesce(trim(_reason),'')='' then raise exception 'Destination and reason are required'; end if;
  if _return_at <= _out_at then raise exception 'Return time must be after departure'; end if;
  if _type='outing' and _out_at < now() + interval '4 hours' then raise exception 'Outing requests need at least 4 hours notice'; end if;
  if _warden is not null and not exists(select 1 from wardens where id=_warden and status='active') then raise exception 'Selected warden is not available'; end if;
  insert into permission_requests(student_id,permission_type,destination,reason,out_at,expected_return_at,emergency_contact,risk_flag,preferred_warden_id)
  values (s.id,_type,_destination,_reason,_out_at,_return_at,coalesce(nullif(_contact,''),s.parent_mobile),s.late_count>=3,_warden) returning id into rid;
  insert into notifications(user_id,title,message,notification_type) values (auth.uid(),'Request submitted','Your request is awaiting warden approval.','info');
  for w in select wd.user_id from warden_blocks wb join wardens wd on wd.id=wb.warden_id where wb.block_id=s.block_id and wd.user_id is not null
    union select user_id from wardens where id=_warden and user_id is not null loop
    insert into notifications(user_id,title,message,notification_type) values (w.user_id,'New permission request',s.full_name||' ('||s.usn||') requested '||_type||case when s.late_count>=3 then ' — HIGH RISK student' else '' end,'request');
  end loop;
  insert into audit_logs(actor_user_id,action,entity_type,entity_id,metadata) values (auth.uid(),'permission.submitted','permission_request',rid,jsonb_build_object('preferred_warden',_warden));
  return rid;
end $function$;
GRANT EXECUTE ON FUNCTION public.hpms_submit_permission(permission_type,text,text,timestamptz,timestamptz,text,uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.hpms_can_manage_request(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.hpms_warden_requests()
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $function$
  select coalesce(jsonb_agg(hpms_request_json(r.id) order by r.created_at desc),'[]') from (
    select r.id,r.created_at from permission_requests r where hpms_can_manage_request(r.id) order by r.created_at desc limit 300) r
$function$;

CREATE OR REPLACE FUNCTION public.hpms_request_json(_req uuid)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $function$
  select jsonb_build_object(
    'id',r.id,'permission_type',r.permission_type,'destination',r.destination,'reason',r.reason,
    'out_at',r.out_at,'expected_return_at',r.expected_return_at,'status',r.status,
    'rejection_reason',r.rejection_reason,'risk_flag',r.risk_flag,'created_at',r.created_at,
    'approved_at',r.approved_at,'emergency_contact',r.emergency_contact,
    'student',jsonb_build_object('id',s.id,'full_name',s.full_name,'usn',s.usn,'photo_url',s.photo_url,
      'branch',s.branch,'year',s.year,'late_count',s.late_count,'mobile',s.mobile,'email',s.email,'floor',s.floor,
      'parent_mobile',case when r.permission_type='home_going' then s.parent_mobile else null end,
      'block',b.name,'room',rm.room_number),
    'warden',(select w.full_name from warden_blocks wb join wardens w on w.id=wb.warden_id where wb.block_id=s.block_id limit 1),
    'chosen_warden',(select w.full_name from wardens w where w.id=r.preferred_warden_id),
    'qr',(select jsonb_build_object('code',q.permission_code,'payload',q.qr_payload,'status',q.status,
      'out_scanned_at',q.out_scanned_at,'in_scanned_at',q.in_scanned_at) from qr_permissions q where q.request_id=r.id order by q.created_at desc limit 1))
  from permission_requests r join students s on s.id=r.student_id
  left join hostel_blocks b on b.id=s.block_id left join rooms rm on rm.id=s.room_id
  where r.id=_req
$function$;

CREATE OR REPLACE FUNCTION public.hpms_decide(_req uuid, _action text, _reason text DEFAULT NULL::text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $function$
declare r permission_requests; s students; code text; ret text;
begin
  select * into r from permission_requests where id=_req for update;
  if r.id is null then raise exception 'Request not found'; end if;
  if not hpms_can_manage_request(_req) then raise exception 'Not authorised for this student'; end if;
  select * into s from students where id=r.student_id;
  ret := to_char(r.expected_return_at at time zone 'Asia/Kolkata','DD Mon HH12:MI AM');
  if _action='approve' then
    if r.status<>'pending' then raise exception 'Only pending requests can be approved'; end if;
    code := 'HPMS-'||upper(substr(replace(gen_random_uuid()::text,'-',''),1,10));
    update permission_requests set status='approved',approved_at=now(),approved_by=auth.uid(),updated_at=now() where id=_req;
    insert into qr_permissions(request_id,permission_code,qr_payload,status) values (_req,code,'hpms://permission/'||code,'active');
    if s.user_id is not null then insert into notifications(user_id,title,message,notification_type) values (s.user_id,'Request approved — QR ready','Your pass '||code||' is ready.','success'); end if;
    insert into notifications(user_id,title,message,notification_type) values (null,'SMS to parent '||s.parent_mobile,'Your ward '||s.full_name||' (USN '||s.usn||') has received hostel '||replace(r.permission_type::text,'_',' ')||' permission. Expected return: '||ret||'.','sms');
  elsif _action='reject' then
    if r.status<>'pending' then raise exception 'Only pending requests can be rejected'; end if;
    if coalesce(trim(_reason),'')='' then raise exception 'A rejection reason is required'; end if;
    update permission_requests set status='rejected',rejection_reason=_reason,updated_at=now() where id=_req;
    if s.user_id is not null then insert into notifications(user_id,title,message,notification_type) values (s.user_id,'Request rejected',_reason,'error'); end if;
  elsif _action='cancel' then
    if r.status not in ('approved','pending') then raise exception 'Only requests not yet used can be cancelled'; end if;
    update permission_requests set status='cancelled',cancelled_by_parent_at=now(),rejection_reason=coalesce(_reason,rejection_reason),updated_at=now() where id=_req;
    update qr_permissions set status='revoked',revoked_at=now(),updated_at=now() where request_id=_req;
    if s.user_id is not null then insert into notifications(user_id,title,message,notification_type) values (s.user_id,'Permission cancelled',coalesce(_reason,'Your QR pass is no longer valid.'),'error'); end if;
  else raise exception 'Unknown action'; end if;
  insert into audit_logs(actor_user_id,action,entity_type,entity_id,metadata) values (auth.uid(),'permission.'||_action,'permission_request',_req,jsonb_build_object('reason',_reason,'student',s.usn));
  return hpms_request_json(_req);
end $function$;