CREATE OR REPLACE FUNCTION public.business_dashboard(p_company_id uuid, p_month text, p_today date DEFAULT current_date)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY INVOKER SET search_path = public AS $$
DECLARE v_month date; v_next date; v_summary jsonb; v_series jsonb; v_payments jsonb; v_overdue jsonb; v_products jsonb;
BEGIN
 IF auth.uid() IS NULL OR NOT EXISTS(SELECT 1 FROM public.business_companies WHERE id=p_company_id AND user_id=auth.uid()) THEN RAISE EXCEPTION 'Empresa não encontrada ou sem permissão.'; END IF;
 IF coalesce(p_month,'') !~ '^[0-9]{4}-[0-9]{2}$' THEN RAISE EXCEPTION 'Mês inválido.'; END IF;
 v_month:=(p_month||'-01')::date; v_next:=(v_month+interval '1 month')::date;
 SELECT jsonb_build_object(
 'sales',coalesce((SELECT sum(amount) FROM public.business_sale_installments WHERE company_id=p_company_id AND due_date>=v_month AND due_date<v_next),0),
 'costs',coalesce((SELECT sum(amount) FROM public.business_expenses WHERE company_id=p_company_id AND kind='cost' AND expense_date>=v_month AND expense_date<v_next),0)+coalesce((SELECT sum(total_amount) FROM public.business_purchases WHERE company_id=p_company_id AND purchase_date>=v_month AND purchase_date<v_next),0),
 'investments',coalesce((SELECT sum(amount) FROM public.business_expenses WHERE company_id=p_company_id AND kind='investment' AND expense_date>=v_month AND expense_date<v_next),0),
 'merchandise',coalesce((SELECT sum(total_amount) FROM public.business_purchases WHERE company_id=p_company_id AND purchase_date>=v_month AND purchase_date<v_next),0),
 'received',coalesce((SELECT sum(amount) FROM public.business_sale_installments WHERE company_id=p_company_id AND received AND coalesce(received_date,due_date)>=v_month AND coalesce(received_date,due_date)<v_next),0),
 'dueThisMonth',coalesce((SELECT sum(amount) FROM public.business_sale_installments WHERE company_id=p_company_id AND NOT received AND due_date>=v_month AND due_date<v_next),0),
 'saleCount',(SELECT count(DISTINCT sale_id) FROM public.business_sale_installments WHERE company_id=p_company_id AND due_date>=v_month AND due_date<v_next)
 ) INTO v_summary;
 v_summary:=jsonb_set(v_summary,'{outputs}',to_jsonb((v_summary->>'costs')::numeric+(v_summary->>'investments')::numeric));
 v_summary:=jsonb_set(v_summary,'{balance}',to_jsonb((v_summary->>'sales')::numeric-(v_summary->>'outputs')::numeric));
 WITH months AS (SELECT (v_month-n*interval '1 month')::date AS start_date FROM generate_series(5,0,-1) n), totals AS (
 SELECT m.start_date,
 coalesce((SELECT sum(amount) FROM public.business_sale_installments WHERE company_id=p_company_id AND due_date>=m.start_date AND due_date<(m.start_date+interval '1 month')::date),0) AS sales,
 coalesce((SELECT sum(amount) FROM public.business_expenses WHERE company_id=p_company_id AND kind='cost' AND expense_date>=m.start_date AND expense_date<(m.start_date+interval '1 month')::date),0)+coalesce((SELECT sum(total_amount) FROM public.business_purchases WHERE company_id=p_company_id AND purchase_date>=m.start_date AND purchase_date<(m.start_date+interval '1 month')::date),0) AS costs,
 coalesce((SELECT sum(amount) FROM public.business_expenses WHERE company_id=p_company_id AND kind='investment' AND expense_date>=m.start_date AND expense_date<(m.start_date+interval '1 month')::date),0) AS investments FROM months m)
 SELECT coalesce(jsonb_agg(jsonb_build_object('month',to_char(start_date,'YYYY-MM'),'vendas',sales,'custos',costs,'investimentos',investments) ORDER BY start_date),'[]'::jsonb) INTO v_series FROM totals;
 WITH methods AS (SELECT unnest(ARRAY['card','boleto','pix','promissoria']) AS method)
 SELECT coalesce(jsonb_agg(jsonb_build_object('method',m.method,'value',coalesce((SELECT sum(i.amount) FROM public.business_sale_installments i JOIN public.business_sales s ON s.id=i.sale_id AND s.company_id=i.company_id WHERE i.company_id=p_company_id AND s.payment_method=m.method AND i.due_date>=v_month AND i.due_date<v_next),0)) ORDER BY m.method),'[]'::jsonb) INTO v_payments FROM methods m;
 SELECT coalesce(jsonb_agg(jsonb_build_object('clientId',g.client_id,'clientName',g.client_name,'cpf',g.cpf,'amount',g.amount,'installments',g.installments,'oldestDueDate',g.oldest_due,'saleIds',g.sale_ids) ORDER BY g.amount DESC,g.oldest_due),'[]'::jsonb) INTO v_overdue FROM (
 SELECT c.id AS client_id,c.name AS client_name,c.cpf,sum(i.amount) AS amount,count(*) AS installments,min(i.due_date) AS oldest_due,jsonb_agg(DISTINCT s.id) AS sale_ids FROM public.business_sale_installments i JOIN public.business_sales s ON s.id=i.sale_id AND s.company_id=i.company_id JOIN public.business_clients c ON c.id=s.client_id AND c.company_id=s.company_id WHERE i.company_id=p_company_id AND NOT i.received AND i.due_date<p_today GROUP BY c.id,c.name,c.cpf) g;
 SELECT coalesce(jsonb_agg(to_jsonb(g) ORDER BY g.value DESC),'[]'::jsonb) INTO v_products FROM (
 SELECT i.product_id AS "productId",max(i.product_name) AS name,sum(round(i.quantity*i.unit_price,2)) AS value FROM public.business_sale_items i JOIN public.business_sales s ON s.id=i.sale_id AND s.company_id=i.company_id WHERE i.company_id=p_company_id AND s.sale_date>=v_month AND s.sale_date<v_next GROUP BY i.product_id) g;
 RETURN jsonb_build_object('summary',v_summary,'series',v_series,'payments',v_payments,'overdue',v_overdue,'productTotals',v_products);
END $$;
REVOKE EXECUTE ON FUNCTION public.business_dashboard(uuid,text,date) FROM public,anon;
GRANT EXECUTE ON FUNCTION public.business_dashboard(uuid,text,date) TO authenticated,service_role;

CREATE OR REPLACE FUNCTION public.update_business_sale(p_payload jsonb) RETURNS public.business_sales
LANGUAGE plpgsql SECURITY INVOKER SET search_path=public AS $$
DECLARE v_sale public.business_sales; v_item jsonb; v_row public.business_sale_items; v_inst public.business_sale_installments; v_expected jsonb; v_total numeric:=0; v_installment_total numeric:=0; v_saved public.business_sales;
BEGIN
 SELECT * INTO v_sale FROM public.business_sales WHERE id=(p_payload->>'sale_id')::uuid FOR UPDATE;
 IF NOT FOUND OR auth.uid() IS NULL OR NOT EXISTS(SELECT 1 FROM public.business_companies WHERE id=v_sale.company_id AND user_id=auth.uid()) THEN RAISE EXCEPTION 'Venda não encontrada ou sem permissão.'; END IF;
 PERFORM id FROM public.business_sale_items WHERE sale_id=v_sale.id AND company_id=v_sale.company_id ORDER BY id FOR UPDATE;
 PERFORM id FROM public.business_sale_installments WHERE sale_id=v_sale.id AND company_id=v_sale.company_id ORDER BY id FOR UPDATE;
 SELECT jsonb_build_object('sale',jsonb_build_object('clientId',v_sale.client_id,'saleDate',v_sale.sale_date,'paymentMethod',v_sale.payment_method,'notes',v_sale.notes,'totalAmount',v_sale.total_amount),
 'items',coalesce((SELECT jsonb_agg(jsonb_build_object('id',id,'quantity',quantity,'unitPrice',unit_price) ORDER BY id) FROM public.business_sale_items WHERE sale_id=v_sale.id AND company_id=v_sale.company_id),'[]'::jsonb),
 'installments',coalesce((SELECT jsonb_agg(jsonb_build_object('id',id,'amount',amount,'dueDate',due_date,'received',received,'receivedDate',received_date) ORDER BY id) FROM public.business_sale_installments WHERE sale_id=v_sale.id AND company_id=v_sale.company_id),'[]'::jsonb)) INTO v_expected;
 IF v_expected IS DISTINCT FROM p_payload->'expected' THEN RAISE EXCEPTION 'A venda mudou durante a edição. Feche e abra novamente para atualizar.'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.business_clients WHERE id=(p_payload->>'client_id')::uuid AND company_id=v_sale.company_id) THEN RAISE EXCEPTION 'Selecione um cliente desta empresa.'; END IF;
 IF coalesce(p_payload->>'payment_method','') NOT IN ('card','boleto','pix','promissoria') OR (p_payload->>'sale_date')::date IS NULL THEN RAISE EXCEPTION 'Revise a data e a forma de pagamento.'; END IF;
 IF jsonb_typeof(p_payload->'items') IS DISTINCT FROM 'array' OR jsonb_typeof(p_payload->'installments') IS DISTINCT FROM 'array' THEN RAISE EXCEPTION 'Itens e parcelas inválidos.'; END IF;
 IF jsonb_array_length(p_payload->'items') <> (SELECT count(*) FROM public.business_sale_items WHERE sale_id=v_sale.id AND company_id=v_sale.company_id) OR jsonb_array_length(p_payload->'items')<>(SELECT count(DISTINCT value->>'id') FROM jsonb_array_elements(p_payload->'items')) THEN RAISE EXCEPTION 'Revise os itens da venda.'; END IF;
 IF jsonb_array_length(p_payload->'installments') <> (SELECT count(*) FROM public.business_sale_installments WHERE sale_id=v_sale.id AND company_id=v_sale.company_id) OR jsonb_array_length(p_payload->'installments')<>(SELECT count(DISTINCT value->>'id') FROM jsonb_array_elements(p_payload->'installments')) THEN RAISE EXCEPTION 'Revise as parcelas da venda.'; END IF;
 FOR v_item IN SELECT value FROM jsonb_array_elements(p_payload->'items') LOOP
 SELECT * INTO v_row FROM public.business_sale_items WHERE id=(v_item->>'id')::uuid AND sale_id=v_sale.id AND company_id=v_sale.company_id;
 IF NOT FOUND OR (v_item->>'quantity')::numeric IS NULL OR (v_item->>'quantity')::numeric<=0 OR (v_item->>'quantity')::numeric>=1e12 OR (v_item->>'unit_price')::numeric IS NULL OR (v_item->>'unit_price')::numeric<0 OR (v_item->>'unit_price')::numeric>=1e12 THEN RAISE EXCEPTION 'Quantidade ou preço inválido.'; END IF;
 v_total:=v_total+round((v_item->>'quantity')::numeric*(v_item->>'unit_price')::numeric,2);
 END LOOP;
 FOR v_item IN SELECT value FROM jsonb_array_elements(p_payload->'installments') LOOP
 SELECT * INTO v_inst FROM public.business_sale_installments WHERE id=(v_item->>'id')::uuid AND sale_id=v_sale.id AND company_id=v_sale.company_id;
 IF NOT FOUND OR (v_item->>'amount')::numeric IS NULL OR (v_item->>'amount')::numeric<0 OR (v_item->>'amount')::numeric>=1e12 OR (v_item->>'amount')::numeric<>round((v_item->>'amount')::numeric,2) OR (v_item->>'due_date')::date IS NULL THEN RAISE EXCEPTION 'Parcela inválida.'; END IF;
 IF v_inst.received AND (v_inst.amount IS DISTINCT FROM (v_item->>'amount')::numeric OR v_inst.due_date IS DISTINCT FROM (v_item->>'due_date')::date) THEN RAISE EXCEPTION 'Parcelas recebidas devem ser preservadas.'; END IF;
 v_installment_total:=v_installment_total+(v_item->>'amount')::numeric;
 END LOOP;
 IF v_total<=0 OR v_total<>v_installment_total THEN RAISE EXCEPTION 'A soma das parcelas deve ser igual ao total da venda.'; END IF;
 PERFORM p.id FROM public.business_products p WHERE p.company_id=v_sale.company_id AND p.id IN (SELECT product_id FROM public.business_sale_items WHERE sale_id=v_sale.id AND company_id=v_sale.company_id) ORDER BY p.id FOR UPDATE;
 -- Decreases release stock before any increases; updates retain historical purchase costs.
 FOR v_item IN SELECT value FROM jsonb_array_elements(p_payload->'items') ORDER BY (value->>'quantity')::numeric LOOP
 UPDATE public.business_sale_items SET quantity=(v_item->>'quantity')::numeric,unit_price=(v_item->>'unit_price')::numeric WHERE id=(v_item->>'id')::uuid AND sale_id=v_sale.id AND company_id=v_sale.company_id AND quantity>(v_item->>'quantity')::numeric;
 END LOOP;
 FOR v_item IN SELECT value FROM jsonb_array_elements(p_payload->'items') LOOP
 UPDATE public.business_sale_items SET quantity=(v_item->>'quantity')::numeric,unit_price=(v_item->>'unit_price')::numeric WHERE id=(v_item->>'id')::uuid AND sale_id=v_sale.id AND company_id=v_sale.company_id AND (quantity IS DISTINCT FROM (v_item->>'quantity')::numeric OR unit_price IS DISTINCT FROM (v_item->>'unit_price')::numeric);
 END LOOP;
 FOR v_item IN SELECT value FROM jsonb_array_elements(p_payload->'installments') LOOP
 UPDATE public.business_sale_installments SET amount=(v_item->>'amount')::numeric,due_date=(v_item->>'due_date')::date WHERE id=(v_item->>'id')::uuid AND sale_id=v_sale.id AND company_id=v_sale.company_id AND NOT received;
 END LOOP;
 UPDATE public.business_sales SET client_id=(p_payload->>'client_id')::uuid,sale_date=(p_payload->>'sale_date')::date,payment_method=p_payload->>'payment_method',notes=nullif(trim(p_payload->>'notes'),''),total_amount=v_total WHERE id=v_sale.id AND company_id=v_sale.company_id RETURNING * INTO v_saved;
 RETURN v_saved;
END $$;
REVOKE EXECUTE ON FUNCTION public.update_business_sale(jsonb) FROM public,anon;
GRANT EXECUTE ON FUNCTION public.update_business_sale(jsonb) TO authenticated,service_role;