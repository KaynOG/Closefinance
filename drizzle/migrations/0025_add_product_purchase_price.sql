ALTER TABLE public.business_products
  ADD COLUMN purchase_price numeric;

ALTER TABLE public.business_products
  ADD CONSTRAINT business_products_purchase_price_nonnegative
  CHECK (purchase_price IS NULL OR purchase_price >= 0);

CREATE OR REPLACE FUNCTION public.restore_business_backup(p_payload jsonb, p_replace boolean DEFAULT false)
RETURNS jsonb
LANGUAGE plpgsql VOLATILE SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_row jsonb;
  v_company_id uuid;
  v_logo text;
  v_key_id uuid;
  v_existing uuid[];
  v_admin boolean;
BEGIN
  IF v_uid IS NULL OR jsonb_typeof(p_payload) <> 'object' THEN RAISE EXCEPTION 'Backup empresarial inválido.'; END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended(v_uid::text, 7));
  SELECT coalesce(array_agg(id), '{}'::uuid[]) INTO v_existing FROM public.business_companies WHERE user_id = v_uid;
  v_admin := public.has_role(v_uid, 'admin');
  IF p_replace THEN DELETE FROM public.business_companies WHERE user_id = v_uid; END IF;

  FOR v_row IN SELECT value FROM jsonb_array_elements(coalesce(p_payload->'companies', '[]'::jsonb)) LOOP
    v_company_id := (v_row->>'id')::uuid;
    v_key_id := nullif(v_row->>'access_key_id', '')::uuid;
    IF NOT v_admin AND NOT v_company_id = ANY(v_existing) AND NOT EXISTS (
      SELECT 1 FROM public.business_access_keys k WHERE k.id = v_key_id AND k.redeemed_by = v_uid
    ) THEN
      RAISE EXCEPTION 'A empresa não possui uma permissão válida nesta conta.';
    END IF;
    IF v_key_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.business_access_keys k WHERE k.id = v_key_id AND k.redeemed_by = v_uid) THEN
      v_key_id := NULL;
    END IF;
    IF v_key_id IS NOT NULL AND EXISTS (SELECT 1 FROM public.business_companies c WHERE c.access_key_id = v_key_id AND c.id <> v_company_id) THEN
      RAISE EXCEPTION 'A chave desta empresa já está vinculada a outro cadastro.';
    END IF;
    v_logo := nullif(v_row->>'logo_path', '');
    IF v_logo IS NOT NULL AND split_part(v_logo, '/', 1) <> v_uid::text THEN v_logo := NULL; END IF;
    INSERT INTO public.business_companies (id, user_id, access_key_id, name, logo_path, created_at, updated_at)
      VALUES (v_company_id, v_uid, v_key_id, v_row->>'name', v_logo, coalesce((v_row->>'created_at')::timestamptz, now()), coalesce((v_row->>'updated_at')::timestamptz, now()))
      ON CONFLICT DO NOTHING;
    IF NOT EXISTS (SELECT 1 FROM public.business_companies WHERE id = v_company_id AND user_id = v_uid) THEN
      RAISE EXCEPTION 'O backup contém uma empresa que não pertence a esta conta.';
    END IF;
    IF v_key_id IS NOT NULL THEN
      UPDATE public.business_access_keys SET company_id = v_company_id WHERE id = v_key_id AND redeemed_by = v_uid;
    END IF;
  END LOOP;

  FOR v_row IN SELECT value FROM jsonb_array_elements(coalesce(p_payload->'clients', '[]'::jsonb)) LOOP
    IF NOT EXISTS (SELECT 1 FROM public.business_companies WHERE id = (v_row->>'company_id')::uuid AND user_id = v_uid) THEN RAISE EXCEPTION 'Cliente com empresa inválida.'; END IF;
    INSERT INTO public.business_clients (id, company_id, name, cpf, contact, created_at)
      VALUES ((v_row->>'id')::uuid, (v_row->>'company_id')::uuid, v_row->>'name', nullif(v_row->>'cpf', ''), nullif(v_row->>'contact', ''), coalesce((v_row->>'created_at')::timestamptz, now())) ON CONFLICT DO NOTHING;
  END LOOP;
  FOR v_row IN SELECT value FROM jsonb_array_elements(coalesce(p_payload->'suppliers', '[]'::jsonb)) LOOP
    IF NOT EXISTS (SELECT 1 FROM public.business_companies WHERE id = (v_row->>'company_id')::uuid AND user_id = v_uid) THEN RAISE EXCEPTION 'Fornecedor com empresa inválida.'; END IF;
    INSERT INTO public.business_suppliers (id, company_id, name, contact, product_name, notes, created_at)
      VALUES ((v_row->>'id')::uuid, (v_row->>'company_id')::uuid, v_row->>'name', v_row->>'contact', v_row->>'product_name', nullif(v_row->>'notes', ''), coalesce((v_row->>'created_at')::timestamptz, now())) ON CONFLICT DO NOTHING;
  END LOOP;
  FOR v_row IN SELECT value FROM jsonb_array_elements(coalesce(p_payload->'products', '[]'::jsonb)) LOOP
    IF NOT EXISTS (SELECT 1 FROM public.business_companies WHERE id = (v_row->>'company_id')::uuid AND user_id = v_uid) THEN RAISE EXCEPTION 'Produto com empresa inválida.'; END IF;
    INSERT INTO public.business_products (id, company_id, name, price, purchase_price, unit, active, created_at)
      VALUES ((v_row->>'id')::uuid, (v_row->>'company_id')::uuid, v_row->>'name', (v_row->>'price')::numeric, nullif(v_row->>'purchase_price', '')::numeric, coalesce(v_row->>'unit', 'un'), coalesce((v_row->>'active')::boolean, true), coalesce((v_row->>'created_at')::timestamptz, now())) ON CONFLICT DO NOTHING;
  END LOOP;
  FOR v_row IN SELECT value FROM jsonb_array_elements(coalesce(p_payload->'sales', '[]'::jsonb)) LOOP
    IF NOT EXISTS (SELECT 1 FROM public.business_companies WHERE id = (v_row->>'company_id')::uuid AND user_id = v_uid) THEN RAISE EXCEPTION 'Venda com empresa inválida.'; END IF;
    INSERT INTO public.business_sales (id, company_id, client_id, sale_date, payment_method, total_amount, installments_total, notes, created_at)
      VALUES ((v_row->>'id')::uuid, (v_row->>'company_id')::uuid, (v_row->>'client_id')::uuid, (v_row->>'sale_date')::date, v_row->>'payment_method', (v_row->>'total_amount')::numeric, (v_row->>'installments_total')::integer, nullif(v_row->>'notes', ''), coalesce((v_row->>'created_at')::timestamptz, now())) ON CONFLICT DO NOTHING;
  END LOOP;
  FOR v_row IN SELECT value FROM jsonb_array_elements(coalesce(p_payload->'purchases', '[]'::jsonb)) LOOP
    IF NOT EXISTS (SELECT 1 FROM public.business_companies WHERE id = (v_row->>'company_id')::uuid AND user_id = v_uid) THEN RAISE EXCEPTION 'Compra com empresa inválida.'; END IF;
    INSERT INTO public.business_purchases (id, company_id, supplier_id, total_amount, purchase_date, installments_total, notes, created_at)
      VALUES ((v_row->>'id')::uuid, (v_row->>'company_id')::uuid, (v_row->>'supplier_id')::uuid, (v_row->>'total_amount')::numeric, (v_row->>'purchase_date')::date, (v_row->>'installments_total')::integer, nullif(v_row->>'notes', ''), coalesce((v_row->>'created_at')::timestamptz, now())) ON CONFLICT DO NOTHING;
  END LOOP;
  FOR v_row IN SELECT value FROM jsonb_array_elements(coalesce(p_payload->'expenses', '[]'::jsonb)) LOOP
    IF NOT EXISTS (SELECT 1 FROM public.business_companies WHERE id = (v_row->>'company_id')::uuid AND user_id = v_uid) THEN RAISE EXCEPTION 'Saída com empresa inválida.'; END IF;
    INSERT INTO public.business_expenses (id, company_id, name, amount, expense_date, kind, supplier_id, notes, created_at)
      VALUES ((v_row->>'id')::uuid, (v_row->>'company_id')::uuid, v_row->>'name', (v_row->>'amount')::numeric, (v_row->>'expense_date')::date, v_row->>'kind', nullif(v_row->>'supplier_id', '')::uuid, nullif(v_row->>'notes', ''), coalesce((v_row->>'created_at')::timestamptz, now())) ON CONFLICT DO NOTHING;
  END LOOP;
  FOR v_row IN SELECT value FROM jsonb_array_elements(coalesce(p_payload->'saleItems', '[]'::jsonb)) LOOP
    IF NOT EXISTS (SELECT 1 FROM public.business_companies WHERE id = (v_row->>'company_id')::uuid AND user_id = v_uid) THEN RAISE EXCEPTION 'Item com empresa inválida.'; END IF;
    INSERT INTO public.business_sale_items (id, company_id, sale_id, product_id, product_name, quantity, unit_price, created_at)
      VALUES ((v_row->>'id')::uuid, (v_row->>'company_id')::uuid, (v_row->>'sale_id')::uuid, (v_row->>'product_id')::uuid, v_row->>'product_name', (v_row->>'quantity')::numeric, (v_row->>'unit_price')::numeric, coalesce((v_row->>'created_at')::timestamptz, now())) ON CONFLICT DO NOTHING;
  END LOOP;
  FOR v_row IN SELECT value FROM jsonb_array_elements(coalesce(p_payload->'saleInstallments', '[]'::jsonb)) LOOP
    IF NOT EXISTS (SELECT 1 FROM public.business_companies WHERE id = (v_row->>'company_id')::uuid AND user_id = v_uid) THEN RAISE EXCEPTION 'Recebimento com empresa inválida.'; END IF;
    INSERT INTO public.business_sale_installments (id, company_id, sale_id, number, amount, due_date, received, received_date, created_at)
      VALUES ((v_row->>'id')::uuid, (v_row->>'company_id')::uuid, (v_row->>'sale_id')::uuid, (v_row->>'number')::integer, (v_row->>'amount')::numeric, (v_row->>'due_date')::date, coalesce((v_row->>'received')::boolean, false), nullif(v_row->>'received_date', '')::date, coalesce((v_row->>'created_at')::timestamptz, now())) ON CONFLICT DO NOTHING;
  END LOOP;
  FOR v_row IN SELECT value FROM jsonb_array_elements(coalesce(p_payload->'purchaseInstallments', '[]'::jsonb)) LOOP
    IF NOT EXISTS (SELECT 1 FROM public.business_companies WHERE id = (v_row->>'company_id')::uuid AND user_id = v_uid) THEN RAISE EXCEPTION 'Parcela com empresa inválida.'; END IF;
    INSERT INTO public.business_purchase_installments (id, company_id, purchase_id, number, amount, due_date, paid, paid_date, created_at)
      VALUES ((v_row->>'id')::uuid, (v_row->>'company_id')::uuid, (v_row->>'purchase_id')::uuid, (v_row->>'number')::integer, (v_row->>'amount')::numeric, (v_row->>'due_date')::date, coalesce((v_row->>'paid')::boolean, false), nullif(v_row->>'paid_date', '')::date, coalesce((v_row->>'created_at')::timestamptz, now())) ON CONFLICT DO NOTHING;
  END LOOP;

  RETURN jsonb_build_object(
    'companies', jsonb_array_length(coalesce(p_payload->'companies', '[]'::jsonb)),
    'sales', jsonb_array_length(coalesce(p_payload->'sales', '[]'::jsonb)),
    'purchases', jsonb_array_length(coalesce(p_payload->'purchases', '[]'::jsonb))
  );
END;
$$;