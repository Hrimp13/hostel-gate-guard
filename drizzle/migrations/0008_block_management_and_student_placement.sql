CREATE OR REPLACE FUNCTION public.hpms_save_block(_id uuid, _name text, _code text, _floors integer)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE bid uuid;
BEGIN
  IF NOT has_role(auth.uid(),'chief_warden') THEN RAISE EXCEPTION 'Chief Warden only'; END IF;
  IF coalesce(trim(_name),'')='' OR coalesce(trim(_code),'')='' THEN RAISE EXCEPTION 'Block name and code are required'; END IF;
  IF length(trim(_name))>60 OR length(trim(_code))>10 THEN RAISE EXCEPTION 'Block name or code is too long'; END IF;
  IF _floors < 1 OR _floors > 30 THEN RAISE EXCEPTION 'Floors must be between 1 and 30'; END IF;
  IF _id IS NULL THEN
    INSERT INTO hostel_blocks(name,code,gender,floors) VALUES (trim(_name),upper(trim(_code)),'mixed',_floors) RETURNING id INTO bid;
  ELSE
    UPDATE hostel_blocks SET name=trim(_name),code=upper(trim(_code)),floors=_floors WHERE id=_id RETURNING id INTO bid;
    IF bid IS NULL THEN RAISE EXCEPTION 'Block not found'; END IF;
  END IF;
  INSERT INTO audit_logs(actor_user_id,action,entity_type,entity_id,metadata) VALUES (auth.uid(),CASE WHEN _id IS NULL THEN 'block.created' ELSE 'block.updated' END,'hostel_block',bid,jsonb_build_object('name',_name,'code',_code,'floors',_floors));
  RETURN bid;
END $$;

CREATE OR REPLACE FUNCTION public.hpms_delete_block(_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF NOT has_role(auth.uid(),'chief_warden') THEN RAISE EXCEPTION 'Chief Warden only'; END IF;
  IF EXISTS(SELECT 1 FROM students WHERE block_id=_id) THEN RAISE EXCEPTION 'Move the students in this block to another block first'; END IF;
  DELETE FROM warden_blocks WHERE block_id=_id;
  DELETE FROM hostel_blocks WHERE id=_id;
  INSERT INTO audit_logs(actor_user_id,action,entity_type,entity_id) VALUES (auth.uid(),'block.deleted','hostel_block',_id);
END $$;

CREATE OR REPLACE FUNCTION public.hpms_update_my_placement(_block uuid, _room_number text, _floor integer, _year integer)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE s students; rid uuid; maxf integer;
BEGIN
  SELECT * INTO s FROM students WHERE user_id=auth.uid();
  IF s.id IS NULL THEN RAISE EXCEPTION 'Student record not found'; END IF;
  IF _year < 1 OR _year > 6 THEN RAISE EXCEPTION 'Year must be between 1 and 6'; END IF;
  IF coalesce(trim(_room_number),'')='' OR length(trim(_room_number))>20 THEN RAISE EXCEPTION 'Enter a valid room number'; END IF;
  SELECT floors INTO maxf FROM hostel_blocks WHERE id=_block;
  IF maxf IS NULL THEN RAISE EXCEPTION 'Block not found'; END IF;
  IF _floor < 0 OR _floor > maxf THEN RAISE EXCEPTION 'Floor must be between 0 and %', maxf; END IF;
  SELECT id INTO rid FROM rooms WHERE block_id=_block AND upper(room_number)=upper(trim(_room_number));
  IF rid IS NULL THEN
    INSERT INTO rooms(block_id,room_number,floor) VALUES (_block,upper(trim(_room_number)),_floor) RETURNING id INTO rid;
  END IF;
  UPDATE students SET block_id=_block, room_id=rid, floor=_floor, year=_year WHERE id=s.id;
  INSERT INTO audit_logs(actor_user_id,action,entity_type,entity_id,metadata) VALUES (auth.uid(),'student.self_placement','student',s.id,
    jsonb_build_object('block_id',_block,'room',_room_number,'floor',_floor,'year',_year));
END $$;

GRANT EXECUTE ON FUNCTION public.hpms_save_block(uuid,text,text,integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.hpms_delete_block(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.hpms_update_my_placement(uuid,text,integer,integer) TO authenticated;