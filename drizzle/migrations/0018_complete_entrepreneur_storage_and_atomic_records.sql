CREATE INDEX business_sales_company_client_idx ON public.business_sales (company_id, client_id);
CREATE INDEX business_sale_items_company_idx ON public.business_sale_items (company_id);
CREATE INDEX business_sale_items_company_sale_idx ON public.business_sale_items (company_id, sale_id);
CREATE INDEX business_sale_installments_company_sale_idx ON public.business_sale_installments (company_id, sale_id);
CREATE INDEX business_purchase_installments_company_purchase_idx ON public.business_purchase_installments (company_id, purchase_id);

CREATE POLICY business_logos_owner_select ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'business-logos' AND (storage.foldername(name))[1] = ((select auth.uid()))::text);
CREATE POLICY business_logos_owner_insert ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'business-logos' AND (storage.foldername(name))[1] = ((select auth.uid()))::text);
CREATE POLICY business_logos_owner_update ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'business-logos' AND (storage.foldername(name))[1] = ((select auth.uid()))::text)
  WITH CHECK (bucket_id = 'business-logos' AND (storage.foldername(name))[1] = ((select auth.uid()))::text);
CREATE POLICY business_logos_owner_delete ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'business-logos' AND (storage.foldername(name))[1] = ((select auth.uid()))::text);

CREATE OR REPLACE FUNCTION public.create_business_sale(p_payload jsonb)
RETURNS public.business_sales
LANGUAGE plpgsql VOLATILE SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_company_id uuid := (p_payload->>'company_id')::uuid;
  v_client_id uuid := (p_payload->>'client_id')::uuid;
  v_sale_date date := (p_payload->>'sale_date')::date;
  v_first_due date := (p_payload->>'first_due_date')::date;
  v_method text := p_payload->>'payment_method';
  v_count integer := coalesce((p_payload->>'installments_total')::integer, 1);
  v_item jsonb;
  v_product public.business_products;
  v_quantity numeric;
  v_price numeric;
  v_total numeric := 0;
  v_total_cents bigint;
  v_base_cents bigint;
  v_remainder integer;
  v_sale public.business_sales;
  v_due date;
  v_month date;
BEGIN
  IF v_uid IS NULL OR NOT EXISTS (SELECT 1 FROM public.business_companies WHERE id = v_company_id AND user_id = v_uid) THEN
    RAISE EXCEPTION 'Empresa não encontrada ou sem permissão.';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.business_clients WHERE id = v_client_id AND company_id = v_company_id) THEN
    RAISE EXCEPTION 'Selecione um cliente desta empresa.';
  END IF;
  IF v_method NOT IN ('card','boleto','pix','promissoria') THEN RAISE EXCEPTION 'Forma de pagamento inválida.'; END IF;
  IF v_count < 1 OR v_count > 120 THEN RAISE EXCEPTION 'Use entre 1 e 120 parcelas.'; END IF;
  IF v_sale_date IS NULL OR v_first_due IS NULL THEN RAISE EXCEPTION 'Informe as datas da venda e da primeira parcela.'; END IF;
  IF coalesce(jsonb_array_length(p_payload->'items'), 0) = 0 THEN RAISE EXCEPTION 'Adicione pelo menos um produto.'; END IF;

  FOR v_item IN SELECT value FROM jsonb_array_elements(p_payload->'items') LOOP
    SELECT * INTO v_product FROM public.business_products
      WHERE id = (v_item->>'product_id')::uuid AND company_id = v_company_id AND active = true;
    IF NOT FOUND THEN RAISE EXCEPTION 'Um dos produtos não pertence a esta empresa ou está inativo.'; END IF;
    v_quantity := (v_item->>'quantity')::numeric;
    v_price := (v_item->>'unit_price')::numeric;
    IF v_quantity <= 0 OR v_price < 0 THEN RAISE EXCEPTION 'Quantidade e preço precisam ser válidos.'; END IF;
    v_total := v_total + round(v_quantity * v_price, 2);
  END LOOP;
  IF v_total <= 0 THEN RAISE EXCEPTION 'A venda precisa ter valor maior que zero.'; END IF;

  INSERT INTO public.business_sales (company_id, client_id, sale_date, payment_method, total_amount, installments_total, notes)
    VALUES (v_company_id, v_client_id, v_sale_date, v_method, v_total, v_count, nullif(trim(p_payload->>'notes'), ''))
    RETURNING * INTO v_sale;

  FOR v_item IN SELECT value FROM jsonb_array_elements(p_payload->'items') LOOP
    INSERT INTO public.business_sale_items (company_id, sale_id, product_id, product_name, quantity, unit_price)
      VALUES (v_company_id, v_sale.id, (v_item->>'product_id')::uuid, v_product.name, (v_item->>'quantity')::numeric, (v_item->>'unit_price')::numeric);
  END LOOP;

  v_total_cents := round(v_total * 100)::bigint;
  v_base_cents := v_total_cents / v_count;
  v_remainder := (v_total_cents % v_count)::integer;
  FOR i IN 0..(v_count - 1) LOOP
    v_month := (date_trunc('month', v_first_due)::date + make_interval(months => i));
    v_due := least(
      v_month + (extract(day from v_first_due)::integer - 1) * interval '1 day',
      (date_trunc('month', v_month) + interval '1 month - 1 day')::date
    )::date;
    INSERT INTO public.business_sale_installments (company_id, sale_id, number, amount, due_date)
      VALUES (v_company_id, v_sale.id, i + 1, (v_base_cents + CASE WHEN i < v_remainder THEN 1 ELSE 0 END)::numeric / 100, v_due);
  END LOOP;
  RETURN v_sale;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.create_business_sale(jsonb) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.create_business_sale(jsonb) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.create_business_purchase(p_payload jsonb)
RETURNS public.business_purchases
LANGUAGE plpgsql VOLATILE SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_company_id uuid := (p_payload->>'company_id')::uuid;
  v_supplier_id uuid := (p_payload->>'supplier_id')::uuid;
  v_purchase_date date := (p_payload->>'purchase_date')::date;
  v_first_due date := (p_payload->>'first_due_date')::date;
  v_count integer := coalesce((p_payload->>'installments_total')::integer, 1);
  v_total numeric := (p_payload->>'total_amount')::numeric;
  v_total_cents bigint;
  v_base_cents bigint;
  v_remainder integer;
  v_purchase public.business_purchases;
  v_due date;
  v_month date;
BEGIN
  IF v_uid IS NULL OR NOT EXISTS (SELECT 1 FROM public.business_companies WHERE id = v_company_id AND user_id = v_uid) THEN
    RAISE EXCEPTION 'Empresa não encontrada ou sem permissão.';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.business_suppliers WHERE id = v_supplier_id AND company_id = v_company_id) THEN
    RAISE EXCEPTION 'Selecione um fornecedor desta empresa.';
  END IF;
  IF v_count < 1 OR v_count > 120 THEN RAISE EXCEPTION 'Use entre 1 e 120 parcelas.'; END IF;
  IF v_total <= 0 THEN RAISE EXCEPTION 'A compra precisa ter valor maior que zero.'; END IF;
  IF v_purchase_date IS NULL OR v_first_due IS NULL THEN RAISE EXCEPTION 'Informe as datas da compra e da primeira parcela.'; END IF;

  INSERT INTO public.business_purchases (company_id, supplier_id, total_amount, purchase_date, installments_total, notes)
    VALUES (v_company_id, v_supplier_id, v_total, v_purchase_date, v_count, nullif(trim(p_payload->>'notes'), ''))
    RETURNING * INTO v_purchase;

  v_total_cents := round(v_total * 100)::bigint;
  v_base_cents := v_total_cents / v_count;
  v_remainder := (v_total_cents % v_count)::integer;
  FOR i IN 0..(v_count - 1) LOOP
    v_month := (date_trunc('month', v_first_due)::date + make_interval(months => i));
    v_due := least(
      v_month + (extract(day from v_first_due)::integer - 1) * interval '1 day',
      (date_trunc('month', v_month) + interval '1 month - 1 day')::date
    )::date;
    INSERT INTO public.business_purchase_installments (company_id, purchase_id, number, amount, due_date)
      VALUES (v_company_id, v_purchase.id, i + 1, (v_base_cents + CASE WHEN i < v_remainder THEN 1 ELSE 0 END)::numeric / 100, v_due);
  END LOOP;
  RETURN v_purchase;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.create_business_purchase(jsonb) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.create_business_purchase(jsonb) TO authenticated, service_role;