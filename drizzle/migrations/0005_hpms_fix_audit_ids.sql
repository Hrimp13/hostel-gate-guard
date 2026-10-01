
create or replace function public.hpms_submit_permission(_type permission_type,_destination text,_reason text,_out_at timestamptz,_return_at timestamptz,_contact text)
returns uuid language plpgsql security definer set search_path=public as $$
declare s students; rid uuid; w record;
begin
  select * into s from students where user_id=auth.uid();
  if s.id is null then raise exception 'Only students can submit requests'; end if;
  if coalesce(trim(_destination),'')='' or coalesce(trim(_reason),'')='' then raise exception 'Destination and reason are required'; end if;
  if _return_at <= _out_at then raise exception 'Return time must be after departure'; end if;
  if _type='outing' and _out_at < now() + interval '4 hours' then raise exception 'Outing requests need at least 4 hours notice'; end if;
  insert into permission_requests(student_id,permission_type,destination,reason,out_at,expected_return_at,emergency_contact,risk_flag)
  values (s.id,_type,_destination,_reason,_out_at,_return_at,coalesce(nullif(_contact,''),s.parent_mobile),s.late_count>=3) returning id into rid;
  insert into notifications(user_id,title,message,notification_type) values (auth.uid(),'Request submitted','Your request is awaiting warden approval.','info');
  for w in select wd.user_id from warden_blocks wb join wardens wd on wd.id=wb.warden_id where wb.block_id=s.block_id and wd.user_id is not null loop
    insert into notifications(user_id,title,message,notification_type) values (w.user_id,'New permission request',s.full_name||' ('||s.usn||') requested '||_type||case when s.late_count>=3 then ' — HIGH RISK student' else '' end,'request');
  end loop;
  insert into audit_logs(actor_user_id,action,entity_type,entity_id) values (auth.uid(),'permission.submitted','permission_request',rid);
  return rid;
end $$;

create or replace function public.hpms_decide(_req uuid,_action text,_reason text default null)
returns jsonb language plpgsql security definer set search_path=public as $$
declare r permission_requests; s students; code text; ret text;
begin
  select * into r from permission_requests where id=_req for update;
  if r.id is null then raise exception 'Request not found'; end if;
  if not hpms_can_manage_student(r.student_id) then raise exception 'Not authorised for this student'; end if;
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
    update permission_requests set status='cancelled',cancelled_by_parent_at=now(),updated_at=now() where id=_req;
    update qr_permissions set status='revoked',revoked_at=now(),updated_at=now() where request_id=_req;
    if s.user_id is not null then insert into notifications(user_id,title,message,notification_type) values (s.user_id,'Permission cancelled by parent','Your QR pass is no longer valid.','error'); end if;
  else raise exception 'Unknown action'; end if;
  insert into audit_logs(actor_user_id,action,entity_type,entity_id,metadata) values (auth.uid(),'permission.'||_action,'permission_request',_req,jsonb_build_object('reason',_reason,'student',s.usn));
  return hpms_request_json(_req);
end $$;

create or replace function public.hpms_scan(_code text,_commit boolean)
returns jsonb language plpgsql security definer set search_path=public as $$
declare q qr_permissions; r permission_requests; s students; wm uuid; result text; late boolean := false; w record;
begin
  if not has_role(auth.uid(),'watchman') then raise exception 'Only security staff can scan passes'; end if;
  select id into wm from watchmen where user_id=auth.uid();
  select * into q from qr_permissions where permission_code=trim(_code) for update;
  if q.id is null then return jsonb_build_object('result','INVALID','message','No pass matches this QR code'); end if;
  select * into r from permission_requests where id=q.request_id;
  select * into s from students where id=r.student_id;
  if q.status='revoked' or r.status='cancelled' then result:='DENIED_CANCELLED';
  elsif q.in_scanned_at is not null then result:='DENIED_USED';
  elsif q.out_scanned_at is null then result:='READY_OUT';
  else result:='READY_IN'; end if;
  if _commit and result='READY_OUT' then
    update qr_permissions set out_scanned_at=now(),status='outside',updated_at=now() where id=q.id;
    update permission_requests set status='outside',updated_at=now() where id=r.id;
    insert into scan_logs(qr_permission_id,scan_type,watchman_id,device_label) values (q.id,'exit',wm,'Gate');
    result:='OUT_RECORDED';
  elsif _commit and result='READY_IN' then
    late := r.permission_type='outing' and now() > r.expected_return_at;
    update qr_permissions set in_scanned_at=now(),completed_at=now(),status='completed',updated_at=now() where id=q.id;
    update permission_requests set status=case when late then 'late_return'::permission_status else 'completed'::permission_status end,completed_at=now(),updated_at=now() where id=r.id;
    insert into scan_logs(qr_permission_id,scan_type,watchman_id,device_label) values (q.id,'return',wm,'Gate');
    if late then
      update students set late_count=late_count+1 where id=s.id;
      insert into misconduct_history(student_id,permission_request_id,category,description,severity,created_by) values (s.id,r.id,'late_return','Returned after permitted time',case when s.late_count+1>=3 then 'high' else 'medium' end,auth.uid());
      insert into notifications(user_id,title,message,notification_type) values (null,'SMS to parent '||s.parent_mobile,'ALERT: '||s.full_name||' returned after the permitted time. This incident has been recorded.','sms');
      if s.user_id is not null then insert into notifications(user_id,title,message,notification_type) values (s.user_id,'Late return recorded','You returned after the permitted time.','warning'); end if;
      for w in select wd.user_id from warden_blocks wb join wardens wd on wd.id=wb.warden_id where wb.block_id=s.block_id and wd.user_id is not null
        union select user_id from chief_warden loop
        insert into notifications(user_id,title,message,notification_type) values (w.user_id,'Late return',s.full_name||' ('||s.usn||') returned late. Late count: '||(s.late_count+1),'warning');
      end loop;
      result:='IN_RECORDED_LATE';
    else result:='IN_RECORDED'; end if;
  end if;
  if _commit then insert into audit_logs(actor_user_id,action,entity_type,entity_id,metadata) values (auth.uid(),'gate.scan','qr_permission',q.id,jsonb_build_object('result',result)); end if;
  return jsonb_build_object('result',result,'request',hpms_request_json(r.id));
end $$;
