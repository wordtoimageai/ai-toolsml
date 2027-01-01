-- Require verified authenticated user matching email for newsletter unsubscribe
-- Removes anonymous unsubscribe abuse and global 3-per-5-minute DoS bottleneck
CREATE OR REPLACE FUNCTION public.unsubscribe_newsletter(p_email text, p_reason text DEFAULT NULL::text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  rows_affected integer;
  v_uid uuid := auth.uid();
  v_user_email text;
  v_email_confirmed timestamptz;
  v_normalized_email text := lower(trim(p_email));
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required to unsubscribe.';
  END IF;

  SELECT lower(email), email_confirmed_at
  INTO v_user_email, v_email_confirmed
  FROM auth.users
  WHERE id = v_uid;

  IF v_email_confirmed IS NULL THEN
    RAISE EXCEPTION 'Verified email address required to unsubscribe.';
  END IF;

  IF v_user_email IS DISTINCT FROM v_normalized_email THEN
    RETURN false;
  END IF;

  UPDATE public.newsletter_subscribers
  SET is_active = false,
      unsubscribed_at = now(),
      unsubscribe_reason = LEFT(COALESCE(p_reason, ''), 100)
  WHERE email = v_normalized_email
    AND is_active = true;

  GET DIAGNOSTICS rows_affected = ROW_COUNT;
  RETURN rows_affected > 0;
END;
$function$;

REVOKE ALL ON FUNCTION public.unsubscribe_newsletter(text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.unsubscribe_newsletter(text, text) TO authenticated;
