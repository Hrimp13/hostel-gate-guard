DROP POLICY IF EXISTS "Users can view block assignments" ON public.warden_blocks;
CREATE POLICY "Wardens and chief wardens can view block assignments"
ON public.warden_blocks FOR SELECT TO authenticated
USING (
  (SELECT public.has_role((SELECT auth.uid()), 'chief_warden'))
  OR EXISTS (SELECT 1 FROM public.wardens w WHERE w.id = warden_blocks.warden_id AND w.user_id = (SELECT auth.uid()))
);