-- Watchmen need read access to verify a scanned pass
CREATE POLICY "Watchmen can view students for verification"
ON public.students FOR SELECT TO authenticated
USING (public.has_role(auth.uid(), 'watchman'));

CREATE POLICY "Watchmen can view requests for verification"
ON public.permission_requests FOR SELECT TO authenticated
USING (public.has_role(auth.uid(), 'watchman'));

CREATE POLICY "Watchmen can record scan transitions"
ON public.qr_permissions FOR UPDATE TO authenticated
USING (public.has_role(auth.uid(), 'watchman'))
WITH CHECK (public.has_role(auth.uid(), 'watchman'));

CREATE POLICY "Watchmen can complete requests on entry"
ON public.permission_requests FOR UPDATE TO authenticated
USING (public.has_role(auth.uid(), 'watchman'))
WITH CHECK (public.has_role(auth.uid(), 'watchman'));

-- Staff directory is readable by signed-in users (names only surface in UI)
CREATE POLICY "Authenticated users can view wardens"
ON public.wardens FOR SELECT TO authenticated
USING (true);

-- Staff can send notifications to students
CREATE POLICY "Staff can create notifications"
ON public.notifications FOR INSERT TO authenticated
WITH CHECK (
  public.has_role(auth.uid(), 'warden')
  OR public.has_role(auth.uid(), 'chief_warden')
  OR public.has_role(auth.uid(), 'watchman')
  OR user_id = auth.uid()
);

-- Chief warden analytics need counts of staff/scan activity (already covered),
-- students must be able to see their own block/room labels
GRANT SELECT ON public.hostel_blocks TO authenticated;
GRANT SELECT ON public.rooms TO authenticated;