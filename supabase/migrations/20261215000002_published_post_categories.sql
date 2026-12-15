CREATE FUNCTION public.published_post_categories()
RETURNS TABLE (category text)
LANGUAGE sql STABLE SECURITY INVOKER
SET search_path = ''
AS $$
  SELECT DISTINCT p.category FROM public.posts AS p
  WHERE p.status = 'published' AND p.category <> ''
  ORDER BY p.category;
$$;

REVOKE ALL ON FUNCTION public.published_post_categories() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.published_post_categories() TO anon, authenticated;
