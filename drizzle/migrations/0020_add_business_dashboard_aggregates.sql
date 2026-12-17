CREATE OR REPLACE FUNCTION public.business_dashboard(p_company_id uuid, p_month text, p_today date DEFAULT current_date)
RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_month date;
  v_next date;
  v_summary jsonb;
  v_series jsonb;
  v_payments jsonb;
  v_overdue jsonb;
BEGIN
  IF v_uid IS NULL OR NOT EXISTS (SELECT 1 FROM public.business_companies WHERE id = p_company_id AND user_id = v_uid) THEN
    RAISE EXCEPTION 'Empresa não encontrada ou sem permissão.';
  END IF;
  IF coalesce(p_month, '') !~ '^[0-9]{4}-[0-9]{2}$' THEN RAISE EXCEPTION 'Mês inválido.'; END IF;
  v_month := (p_month || '-01')::date;
  v_next := (v_month + interval '1 month')::date;

  SELECT jsonb_build_object(
    'sales', coalesce((SELECT sum(s.total_amount) FROM public.business_sales s WHERE s.company_id = p_company_id AND s.sale_date >= v_month AND s.sale_date < v_next), 0),
    'costs', coalesce((SELECT sum(e.amount) FROM public.business_expenses e WHERE e.company_id = p_company_id AND e.kind = 'cost' AND e.expense_date >= v_month AND e.expense_date < v_next), 0) + coalesce((SELECT sum(p.total_amount) FROM public.business_purchases p WHERE p.company_id = p_company_id AND p.purchase_date >= v_month AND p.purchase_date < v_next), 0),
    'investments', coalesce((SELECT sum(e.amount) FROM public.business_expenses e WHERE e.company_id = p_company_id AND e.kind = 'investment' AND e.expense_date >= v_month AND e.expense_date < v_next), 0),
    'merchandise', coalesce((SELECT sum(p.total_amount) FROM public.business_purchases p WHERE p.company_id = p_company_id AND p.purchase_date >= v_month AND p.purchase_date < v_next), 0),
    'received', coalesce((SELECT sum(i.amount) FROM public.business_sale_installments i WHERE i.company_id = p_company_id AND i.received = true AND coalesce(i.received_date, i.due_date) >= v_month AND coalesce(i.received_date, i.due_date) < v_next), 0),
    'dueThisMonth', coalesce((SELECT sum(i.amount) FROM public.business_sale_installments i WHERE i.company_id = p_company_id AND i.received = false AND i.due_date >= v_month AND i.due_date < v_next), 0),
    'saleCount', (SELECT count(*) FROM public.business_sales s WHERE s.company_id = p_company_id AND s.sale_date >= v_month AND s.sale_date < v_next)
  ) INTO v_summary;
  v_summary := jsonb_set(v_summary, '{outputs}', to_jsonb(coalesce((v_summary->>'costs')::numeric, 0) + coalesce((v_summary->>'investments')::numeric, 0)));
  v_summary := jsonb_set(v_summary, '{balance}', to_jsonb(coalesce((v_summary->>'sales')::numeric, 0) - coalesce((v_summary->>'outputs')::numeric, 0)));

  WITH months AS (
    SELECT (v_month - (n * interval '1 month'))::date AS start_date FROM generate_series(5, 0, -1) AS n
  ), totals AS (
    SELECT m.start_date,
      coalesce((SELECT sum(s.total_amount) FROM public.business_sales s WHERE s.company_id = p_company_id AND s.sale_date >= m.start_date AND s.sale_date < (m.start_date + interval '1 month')::date), 0) AS sales,
      coalesce((SELECT sum(e.amount) FROM public.business_expenses e WHERE e.company_id = p_company_id AND e.kind = 'cost' AND e.expense_date >= m.start_date AND e.expense_date < (m.start_date + interval '1 month')::date), 0) + coalesce((SELECT sum(p.total_amount) FROM public.business_purchases p WHERE p.company_id = p_company_id AND p.purchase_date >= m.start_date AND p.purchase_date < (m.start_date + interval '1 month')::date), 0) AS costs,
      coalesce((SELECT sum(e.amount) FROM public.business_expenses e WHERE e.company_id = p_company_id AND e.kind = 'investment' AND e.expense_date >= m.start_date AND e.expense_date < (m.start_date + interval '1 month')::date), 0) AS investments
    FROM months m
  )
  SELECT coalesce(jsonb_agg(jsonb_build_object('month', to_char(start_date, 'YYYY-MM'), 'vendas', sales, 'custos', costs, 'investimentos', investments) ORDER BY start_date), '[]'::jsonb)
    INTO v_series FROM totals;

  WITH methods AS (
    SELECT unnest(ARRAY['card','boleto','pix','promissoria']) AS method
  )
  SELECT coalesce(jsonb_agg(jsonb_build_object('method', m.method, 'value', coalesce((SELECT sum(s.total_amount) FROM public.business_sales s WHERE s.company_id = p_company_id AND s.payment_method = m.method AND s.sale_date >= v_month AND s.sale_date < v_next), 0)) ORDER BY m.method), '[]'::jsonb)
    INTO v_payments FROM methods m;

  SELECT coalesce(jsonb_agg(jsonb_build_object(
    'clientId', grouped.client_id,
    'clientName', grouped.client_name,
    'cpf', grouped.cpf,
    'amount', grouped.amount,
    'installments', grouped.installments,
    'oldestDueDate', grouped.oldest_due,
    'saleIds', grouped.sale_ids
  ) ORDER BY grouped.amount DESC, grouped.oldest_due), '[]'::jsonb)
  INTO v_overdue
  FROM (
    SELECT c.id AS client_id, c.name AS client_name, c.cpf,
      sum(i.amount) AS amount, count(*) AS installments, min(i.due_date) AS oldest_due,
      jsonb_agg(DISTINCT s.id) AS sale_ids
    FROM public.business_sale_installments i
    JOIN public.business_sales s ON s.id = i.sale_id AND s.company_id = i.company_id
    JOIN public.business_clients c ON c.id = s.client_id AND c.company_id = s.company_id
    WHERE i.company_id = p_company_id AND i.received = false AND i.due_date < p_today
    GROUP BY c.id, c.name, c.cpf
  ) grouped;

  RETURN jsonb_build_object('summary', v_summary, 'series', v_series, 'payments', v_payments, 'overdue', v_overdue);
END;
$$;
REVOKE EXECUTE ON FUNCTION public.business_dashboard(uuid, text, date) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.business_dashboard(uuid, text, date) TO authenticated, service_role;