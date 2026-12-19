CREATE OR REPLACE FUNCTION public.business_product_margins(p_company_id uuid, p_month text) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY INVOKER SET search_path=public AS $$
DECLARE v_month date; v_result jsonb;
BEGIN
 IF auth.uid() IS NULL OR NOT EXISTS(SELECT 1 FROM public.business_companies WHERE id=p_company_id AND user_id=auth.uid()) THEN RAISE EXCEPTION 'Empresa não encontrada ou sem permissão.'; END IF;
 IF coalesce(p_month,'') !~ '^[0-9]{4}-[0-9]{2}$' THEN RAISE EXCEPTION 'Mês inválido.'; END IF;
 v_month:=(p_month||'-01')::date;
 SELECT coalesce(jsonb_agg(to_jsonb(g) ORDER BY g."revenue" DESC),'[]'::jsonb) INTO v_result FROM (
 SELECT i.product_id AS "productId", max(i.product_name) AS name, sum(i.quantity) AS quantity,
 sum(round(i.quantity*i.unit_price,2)) AS revenue,
 coalesce(sum(round(i.quantity*i.unit_price,2)) FILTER(WHERE i.purchase_unit_price IS NOT NULL),0) AS "knownRevenue",
 coalesce(sum(round(i.quantity*i.purchase_unit_price,2)),0) AS cost,
 count(*) FILTER(WHERE i.purchase_unit_price IS NULL) AS "missingCost"
 FROM public.business_sale_items i JOIN public.business_sales s ON s.id=i.sale_id AND s.company_id=i.company_id
 WHERE i.company_id=p_company_id AND s.sale_date>=v_month AND s.sale_date<(v_month+interval '1 month')::date GROUP BY i.product_id
 ) g;
 RETURN v_result;
END $$;
REVOKE ALL ON FUNCTION public.business_product_margins(uuid,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.business_product_margins(uuid,text) TO authenticated,service_role;