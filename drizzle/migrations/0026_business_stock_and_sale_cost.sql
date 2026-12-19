ALTER TABLE public.business_products ADD COLUMN stock_quantity numeric CHECK (stock_quantity IS NULL OR (stock_quantity >= 0 AND stock_quantity < 1000000000000));
ALTER TABLE public.business_sale_items ADD COLUMN purchase_unit_price numeric CHECK (purchase_unit_price IS NULL OR (purchase_unit_price >= 0 AND purchase_unit_price < 1000000000000));
CREATE OR REPLACE FUNCTION public.sync_business_sale_stock() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
DECLARE v_product public.business_products; v_available numeric;
BEGIN
 IF current_setting('app.business_restore', true) = 'on' THEN
   IF TG_OP = 'DELETE' THEN RETURN OLD; ELSE RETURN NEW; END IF;
 END IF;
 IF TG_OP IN ('DELETE','UPDATE') THEN
   UPDATE public.business_products SET stock_quantity=stock_quantity+OLD.quantity WHERE id=OLD.product_id AND company_id=OLD.company_id AND stock_quantity IS NOT NULL;
 END IF;
 IF TG_OP IN ('INSERT','UPDATE') THEN
   IF NOT EXISTS(SELECT 1 FROM public.business_sales WHERE id=NEW.sale_id AND company_id=NEW.company_id) THEN RAISE EXCEPTION 'Venda inválida para esta empresa.'; END IF;
   SELECT * INTO v_product FROM public.business_products WHERE id=NEW.product_id AND company_id=NEW.company_id AND active FOR UPDATE;
   IF NOT FOUND THEN RAISE EXCEPTION 'Produto inválido ou inativo.'; END IF;
   IF NEW.quantity IS NULL OR NEW.quantity <= 0 OR NEW.quantity >= 1000000000000 OR NEW.unit_price IS NULL OR NEW.unit_price < 0 OR NEW.unit_price >= 1000000000000 THEN RAISE EXCEPTION 'Quantidade ou preço inválido.'; END IF;
   IF v_product.stock_quantity IS NULL THEN RAISE EXCEPTION 'Informe o estoque do produto % antes de vender.',v_product.name; END IF;
   IF NEW.quantity > v_product.stock_quantity THEN RAISE EXCEPTION 'Estoque insuficiente para %: disponível %.',v_product.name,v_product.stock_quantity; END IF;
   UPDATE public.business_products SET stock_quantity=stock_quantity-NEW.quantity WHERE id=v_product.id;
   IF TG_OP='INSERT' OR NEW.product_id IS DISTINCT FROM OLD.product_id THEN NEW.purchase_unit_price:=v_product.purchase_price; ELSE NEW.purchase_unit_price:=OLD.purchase_unit_price; END IF;
   RETURN NEW;
 END IF;
 RETURN OLD;
END $$;
CREATE TRIGGER business_sale_stock BEFORE INSERT OR UPDATE OR DELETE ON public.business_sale_items FOR EACH ROW EXECUTE FUNCTION public.sync_business_sale_stock();
DO $$ DECLARE v_def text; BEGIN
 SELECT pg_get_functiondef('public.restore_business_backup(jsonb,boolean)'::regprocedure) INTO v_def;
 v_def:=replace(v_def,'  IF p_replace THEN DELETE','  PERFORM set_config(''app.business_restore'', ''on'', true);' || chr(10) || '  IF p_replace THEN DELETE');
 v_def:=replace(v_def,'price, purchase_price, unit, active, created_at)','price, purchase_price, stock_quantity, unit, active, created_at)');
 v_def:=replace(v_def,'nullif(v_row->>''purchase_price'', '''')::numeric, coalesce','nullif(v_row->>''purchase_price'', '''')::numeric, nullif(v_row->>''stock_quantity'', '''')::numeric, coalesce');
 v_def:=replace(v_def,'product_name, quantity, unit_price, created_at)','product_name, quantity, unit_price, purchase_unit_price, created_at)');
 v_def:=replace(v_def,'(v_row->>''unit_price'')::numeric, coalesce','(v_row->>''unit_price'')::numeric, nullif(v_row->>''purchase_unit_price'', '''')::numeric, coalesce');
 v_def:=replace(v_def,'  RETURN jsonb_build_object(','  PERFORM set_config(''app.business_restore'', ''off'', true);' || chr(10) || '  RETURN jsonb_build_object(');
 EXECUTE v_def;
END $$;