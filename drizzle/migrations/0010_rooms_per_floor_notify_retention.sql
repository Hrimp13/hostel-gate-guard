ALTER TABLE public.hostel_blocks ADD COLUMN IF NOT EXISTS rooms_per_floor integer NOT NULL DEFAULT 10;

CREATE OR REPLACE FUNCTION public.hpms_save_block(_id uuid, _name text, _code text, _floors integer, _rooms_per_floor integer)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE bid uuid;
BEGIN
  IF _rooms_per_floor < 1 OR _rooms_per_floor > 200 THEN RAISE EXCEPTION 'Rooms per floor must be between 1 and 200'; END IF;
  bid := hpms_save_block(_id,_name,_code,_floors);
  UPDATE hostel_blocks SET rooms_per_floor=_rooms_per_floor WHERE id=bid;
  RETURN bid;
END $$;

CREATE OR REPLACE FUNCTION public.hpms_notify_status_change()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE s students; w record; msg text;
BEGIN
  IF NEW.status = OLD.status OR NEW.status NOT IN ('approved','rejected','cancelled') THEN RETURN NEW; END IF;
  SELECT * INTO s FROM students WHERE id=NEW.student_id;
  msg := s.full_name||' ('||s.usn||') — '||replace(NEW.permission_type::text,'_',' ')||' request '||NEW.status::text||'.';
  FOR w IN
    SELECT wd.user_id FROM warden_blocks wb JOIN wardens wd ON wd.id=wb.warden_id WHERE wb.block_id=s.block_id AND wd.user_id IS NOT NULL
    UNION SELECT user_id FROM wardens WHERE id=NEW.preferred_warden_id AND user_id IS NOT NULL
    UNION SELECT user_id FROM chief_warden
  LOOP
    IF w.user_id IS DISTINCT FROM auth.uid() THEN
      INSERT INTO notifications(user_id,title,message,notification_type)
      VALUES (w.user_id,'Request '||NEW.status::text,msg,CASE WHEN NEW.status='approved' THEN 'success' ELSE 'warning' END);
    END IF;
  END LOOP;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS permission_requests_notify ON public.permission_requests;
CREATE TRIGGER permission_requests_notify AFTER UPDATE OF status ON public.permission_requests
FOR EACH ROW EXECUTE FUNCTION public.hpms_notify_status_change();

CREATE OR REPLACE FUNCTION public.hpms_old_records(_months integer DEFAULT 6)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF NOT has_role(auth.uid(),'chief_warden') THEN RAISE EXCEPTION 'Chief Warden only'; END IF;
  RETURN jsonb_build_object(
    'requests',(SELECT coalesce(jsonb_agg(hpms_request_json(r.id) ORDER BY r.created_at),'[]') FROM permission_requests r WHERE r.created_at < now() - make_interval(months=>_months)),
    'audit',(SELECT coalesce(jsonb_agg(jsonb_build_object('action',a.action,'created_at',a.created_at,'actor',p.full_name,'metadata',a.metadata) ORDER BY a.created_at),'[]') FROM audit_logs a LEFT JOIN profiles p ON p.id=a.actor_user_id WHERE a.created_at < now() - make_interval(months=>_months)));
END $$;

CREATE OR REPLACE FUNCTION public.hpms_purge_old(_months integer DEFAULT 6)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE cutoff timestamptz; n integer;
BEGIN
  IF NOT has_role(auth.uid(),'chief_warden') THEN RAISE EXCEPTION 'Chief Warden only'; END IF;
  IF _months < 6 THEN RAISE EXCEPTION 'Records must be kept for at least 6 months'; END IF;
  cutoff := now() - make_interval(months=>_months);
  DELETE FROM scan_logs WHERE qr_permission_id IN (SELECT q.id FROM qr_permissions q JOIN permission_requests r ON r.id=q.request_id WHERE r.created_at < cutoff AND r.status NOT IN ('pending','approved','outside'));
  DELETE FROM qr_permissions WHERE request_id IN (SELECT id FROM permission_requests WHERE created_at < cutoff AND status NOT IN ('pending','approved','outside'));
  UPDATE misconduct_history SET permission_request_id=NULL WHERE permission_request_id IN (SELECT id FROM permission_requests WHERE created_at < cutoff AND status NOT IN ('pending','approved','outside'));
  DELETE FROM permission_requests WHERE created_at < cutoff AND status NOT IN ('pending','approved','outside');
  GET DIAGNOSTICS n = ROW_COUNT;
  DELETE FROM notifications WHERE created_at < cutoff;
  DELETE FROM audit_logs WHERE created_at < cutoff;
  INSERT INTO audit_logs(actor_user_id,action,entity_type,metadata) VALUES (auth.uid(),'data.purged','system',jsonb_build_object('months',_months,'requests_removed',n));
  RETURN n;
END $$;

GRANT EXECUTE ON FUNCTION public.hpms_save_block(uuid,text,text,integer,integer), public.hpms_old_records(integer), public.hpms_purge_old(integer) TO authenticated;