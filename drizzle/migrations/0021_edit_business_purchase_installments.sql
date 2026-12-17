CREATE OR REPLACE FUNCTION public.update_business_purchase_installment(p_installment_id uuid, p_amount numeric, p_due_date date)
RETURNS public.business_purchases
LANGUAGE plpgsql VOLATILE SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_installment public.business_purchase_installments;
  v_purchase public.business_purchases;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Entre na sua conta para editar a parcela.'; END IF;
  IF p_amount <= 0 OR p_due_date IS NULL THEN RAISE EXCEPTION 'Informe um valor e uma data válidos.'; END IF;
  SELECT * INTO v_installment FROM public.business_purchase_installments WHERE id = p_installment_id FOR UPDATE;
  IF NOT FOUND OR NOT EXISTS (SELECT 1 FROM public.business_companies WHERE id = v_installment.company_id AND user_id = auth.uid()) THEN
    RAISE EXCEPTION 'Parcela não encontrada ou sem permissão.';
  END IF;
  UPDATE public.business_purchase_installments SET amount = p_amount, due_date = p_due_date WHERE id = p_installment_id;
  UPDATE public.business_purchases p
    SET total_amount = totals.total
    FROM (SELECT purchase_id, sum(amount) AS total FROM public.business_purchase_installments WHERE purchase_id = v_installment.purchase_id GROUP BY purchase_id) totals
    WHERE p.id = totals.purchase_id
    RETURNING p.* INTO v_purchase;
  RETURN v_purchase;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.update_business_purchase_installment(uuid, numeric, date) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.update_business_purchase_installment(uuid, numeric, date) TO authenticated, service_role;