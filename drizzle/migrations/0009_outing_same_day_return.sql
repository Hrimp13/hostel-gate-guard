CREATE OR REPLACE FUNCTION public.hpms_submit_permission(_type permission_type, _destination text, _reason text, _out_at timestamp with time zone, _return_at timestamp with time zone, _contact text, _warden uuid)
 RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
declare s students; rid uuid; w record; local_out timestamp;
begin
  select * into s from students where user_id=auth.uid();
  if s.id is null then raise exception 'Only students can submit requests'; end if;
  if coalesce(trim(_destination),'')='' or coalesce(trim(_reason),'')='' then raise exception 'Destination and reason are required'; end if;
  if _type='outing' then
    local_out := _out_at at time zone 'Asia/Kolkata';
    if local_out::time >= time '19:00' then raise exception 'Outings must start before 7:00 PM'; end if;
    _return_at := (local_out::date + time '19:00') at time zone 'Asia/Kolkata';
  end if;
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