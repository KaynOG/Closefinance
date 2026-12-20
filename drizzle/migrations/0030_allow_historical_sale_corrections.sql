DO $$ DECLARE v_def text; v_updated text; BEGIN
 SELECT pg_get_functiondef('public.sync_business_sale_stock()'::regprocedure) INTO v_def;
 v_updated:=replace(v_def,'AND active FOR UPDATE','AND (active OR (TG_OP = ''UPDATE'' AND NEW.product_id = OLD.product_id AND NEW.company_id = OLD.company_id AND NEW.sale_id = OLD.sale_id)) FOR UPDATE');
 IF v_updated=v_def THEN RAISE EXCEPTION 'Não foi possível localizar a validação de produto.'; END IF;
 EXECUTE v_updated;
 SELECT pg_get_functiondef('public.update_business_sale(jsonb)'::regprocedure) INTO v_def;
 v_updated:=replace(v_def,'(v_item->>''amount'')::numeric<0','(v_item->>''amount'')::numeric<=0');
 IF v_updated=v_def THEN RAISE EXCEPTION 'Não foi possível localizar a validação de parcela.'; END IF;
 EXECUTE v_updated;
END $$;