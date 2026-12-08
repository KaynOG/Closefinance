CREATE OR REPLACE FUNCTION public.categorize_receivable_income()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE v_category uuid;
BEGIN
  IF NEW.type = 'income' AND left(coalesce(NEW.tag, ''), 7) = '__rc__:' THEN
    SELECT id INTO v_category FROM public.categories
    WHERE user_id = NEW.user_id AND lower(trim(name)) = 'renda extra' AND kind = 'income'
    ORDER BY created_at, id LIMIT 1;
    IF v_category IS NULL THEN
      INSERT INTO public.categories(user_id, name, color, kind, icon)
      VALUES(NEW.user_id, 'Renda extra', '#22C3CC', 'income', 'coins')
      RETURNING id INTO v_category;
    END IF;
    NEW.category_id := v_category;
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.categorize_receivable_income() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.categorize_receivable_income() TO authenticated, service_role;
CREATE TRIGGER categorize_receivable_income
BEFORE INSERT OR UPDATE ON public.transactions
FOR EACH ROW EXECUTE FUNCTION public.categorize_receivable_income();