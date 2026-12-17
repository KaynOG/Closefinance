CREATE TABLE public.business_access_keys (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  company_name text NOT NULL,
  active boolean NOT NULL DEFAULT true,
  created_by uuid NOT NULL,
  redeemed_by uuid,
  redeemed_at timestamptz,
  company_id uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.business_access_keys TO authenticated;
GRANT ALL ON public.business_access_keys TO service_role;
ALTER TABLE public.business_access_keys ENABLE ROW LEVEL SECURITY;
CREATE POLICY business_access_keys_admin_all ON public.business_access_keys
  FOR ALL TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin')))
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE INDEX business_access_keys_created_by_idx ON public.business_access_keys (created_by);
CREATE INDEX business_access_keys_redeemed_by_idx ON public.business_access_keys (redeemed_by);

CREATE TABLE public.business_companies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  access_key_id uuid UNIQUE REFERENCES public.business_access_keys(id) ON DELETE SET NULL,
  name text NOT NULL,
  logo_path text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.business_access_keys
  ADD CONSTRAINT business_access_keys_company_fk
  FOREIGN KEY (company_id) REFERENCES public.business_companies(id) ON DELETE SET NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.business_companies TO authenticated;
GRANT ALL ON public.business_companies TO service_role;
ALTER TABLE public.business_companies ENABLE ROW LEVEL SECURITY;
CREATE POLICY business_companies_owner_select ON public.business_companies
  FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY business_companies_admin_insert ON public.business_companies
  FOR INSERT TO authenticated
  WITH CHECK (user_id = (select auth.uid()) AND (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY business_companies_owner_update ON public.business_companies
  FOR UPDATE TO authenticated
  USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY business_companies_owner_delete ON public.business_companies
  FOR DELETE TO authenticated USING (user_id = (select auth.uid()));
CREATE INDEX business_companies_user_idx ON public.business_companies (user_id, created_at DESC);
CREATE INDEX business_access_keys_company_idx ON public.business_access_keys (company_id);

CREATE OR REPLACE FUNCTION public.user_business_company_ids()
RETURNS SETOF uuid
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT id FROM public.business_companies WHERE user_id = (select auth.uid());
$$;
REVOKE EXECUTE ON FUNCTION public.user_business_company_ids() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.user_business_company_ids() TO authenticated, service_role;

CREATE TABLE public.business_clients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.business_companies(id) ON DELETE CASCADE,
  name text NOT NULL,
  cpf text,
  contact text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (company_id, id)
);
CREATE TABLE public.business_suppliers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.business_companies(id) ON DELETE CASCADE,
  name text NOT NULL,
  contact text NOT NULL,
  product_name text NOT NULL,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.business_products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.business_companies(id) ON DELETE CASCADE,
  name text NOT NULL,
  price numeric NOT NULL CHECK (price >= 0),
  unit text NOT NULL DEFAULT 'un',
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.business_sales (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.business_companies(id) ON DELETE CASCADE,
  client_id uuid NOT NULL,
  sale_date date NOT NULL,
  payment_method text NOT NULL CHECK (payment_method IN ('card','boleto','pix','promissoria')),
  total_amount numeric NOT NULL CHECK (total_amount > 0),
  installments_total integer NOT NULL DEFAULT 1 CHECK (installments_total > 0),
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (company_id, id),
  FOREIGN KEY (company_id, client_id) REFERENCES public.business_clients(company_id, id) ON DELETE RESTRICT
);
CREATE TABLE public.business_sale_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.business_companies(id) ON DELETE CASCADE,
  sale_id uuid NOT NULL,
  product_id uuid NOT NULL REFERENCES public.business_products(id) ON DELETE RESTRICT,
  product_name text NOT NULL,
  quantity numeric NOT NULL CHECK (quantity > 0),
  unit_price numeric NOT NULL CHECK (unit_price >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (company_id, sale_id) REFERENCES public.business_sales(company_id, id) ON DELETE CASCADE
);
CREATE TABLE public.business_sale_installments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.business_companies(id) ON DELETE CASCADE,
  sale_id uuid NOT NULL,
  number integer NOT NULL CHECK (number > 0),
  amount numeric NOT NULL CHECK (amount > 0),
  due_date date NOT NULL,
  received boolean NOT NULL DEFAULT false,
  received_date date,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (sale_id, number),
  FOREIGN KEY (company_id, sale_id) REFERENCES public.business_sales(company_id, id) ON DELETE CASCADE
);
CREATE TABLE public.business_expenses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.business_companies(id) ON DELETE CASCADE,
  name text NOT NULL,
  amount numeric NOT NULL CHECK (amount > 0),
  expense_date date NOT NULL,
  kind text NOT NULL CHECK (kind IN ('cost','investment')),
  supplier_id uuid REFERENCES public.business_suppliers(id) ON DELETE SET NULL,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.business_purchases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.business_companies(id) ON DELETE CASCADE,
  supplier_id uuid NOT NULL REFERENCES public.business_suppliers(id) ON DELETE RESTRICT,
  total_amount numeric NOT NULL CHECK (total_amount > 0),
  purchase_date date NOT NULL,
  installments_total integer NOT NULL DEFAULT 1 CHECK (installments_total > 0),
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (company_id, id)
);
CREATE TABLE public.business_purchase_installments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.business_companies(id) ON DELETE CASCADE,
  purchase_id uuid NOT NULL,
  number integer NOT NULL CHECK (number > 0),
  amount numeric NOT NULL CHECK (amount > 0),
  due_date date NOT NULL,
  paid boolean NOT NULL DEFAULT false,
  paid_date date,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (purchase_id, number),
  FOREIGN KEY (company_id, purchase_id) REFERENCES public.business_purchases(company_id, id) ON DELETE CASCADE
);

GRANT SELECT, INSERT, UPDATE, DELETE ON
  public.business_clients, public.business_suppliers, public.business_products,
  public.business_sales, public.business_sale_items, public.business_sale_installments,
  public.business_expenses, public.business_purchases, public.business_purchase_installments
  TO authenticated;
GRANT ALL ON
  public.business_clients, public.business_suppliers, public.business_products,
  public.business_sales, public.business_sale_items, public.business_sale_installments,
  public.business_expenses, public.business_purchases, public.business_purchase_installments
  TO service_role;

ALTER TABLE public.business_clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.business_suppliers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.business_products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.business_sales ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.business_sale_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.business_sale_installments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.business_expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.business_purchases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.business_purchase_installments ENABLE ROW LEVEL SECURITY;

CREATE POLICY business_clients_owner_all ON public.business_clients FOR ALL TO authenticated
  USING (company_id IN (select public.user_business_company_ids())) WITH CHECK (company_id IN (select public.user_business_company_ids()));
CREATE POLICY business_suppliers_owner_all ON public.business_suppliers FOR ALL TO authenticated
  USING (company_id IN (select public.user_business_company_ids())) WITH CHECK (company_id IN (select public.user_business_company_ids()));
CREATE POLICY business_products_owner_all ON public.business_products FOR ALL TO authenticated
  USING (company_id IN (select public.user_business_company_ids())) WITH CHECK (company_id IN (select public.user_business_company_ids()));
CREATE POLICY business_sales_owner_all ON public.business_sales FOR ALL TO authenticated
  USING (company_id IN (select public.user_business_company_ids())) WITH CHECK (company_id IN (select public.user_business_company_ids()));
CREATE POLICY business_sale_items_owner_all ON public.business_sale_items FOR ALL TO authenticated
  USING (company_id IN (select public.user_business_company_ids())) WITH CHECK (company_id IN (select public.user_business_company_ids()));
CREATE POLICY business_sale_installments_owner_all ON public.business_sale_installments FOR ALL TO authenticated
  USING (company_id IN (select public.user_business_company_ids())) WITH CHECK (company_id IN (select public.user_business_company_ids()));
CREATE POLICY business_expenses_owner_all ON public.business_expenses FOR ALL TO authenticated
  USING (company_id IN (select public.user_business_company_ids())) WITH CHECK (company_id IN (select public.user_business_company_ids()));
CREATE POLICY business_purchases_owner_all ON public.business_purchases FOR ALL TO authenticated
  USING (company_id IN (select public.user_business_company_ids())) WITH CHECK (company_id IN (select public.user_business_company_ids()));
CREATE POLICY business_purchase_installments_owner_all ON public.business_purchase_installments FOR ALL TO authenticated
  USING (company_id IN (select public.user_business_company_ids())) WITH CHECK (company_id IN (select public.user_business_company_ids()));

CREATE INDEX business_clients_company_idx ON public.business_clients (company_id, name);
CREATE INDEX business_suppliers_company_idx ON public.business_suppliers (company_id, name);
CREATE INDEX business_products_company_idx ON public.business_products (company_id, active, name);
CREATE INDEX business_sales_company_date_idx ON public.business_sales (company_id, sale_date DESC, id);
CREATE INDEX business_sales_client_idx ON public.business_sales (client_id);
CREATE INDEX business_sale_items_sale_idx ON public.business_sale_items (sale_id);
CREATE INDEX business_sale_items_product_idx ON public.business_sale_items (product_id);
CREATE INDEX business_sale_installments_sale_idx ON public.business_sale_installments (sale_id, number);
CREATE INDEX business_sale_installments_due_idx ON public.business_sale_installments (company_id, received, due_date);
CREATE INDEX business_expenses_company_date_idx ON public.business_expenses (company_id, expense_date DESC, id);
CREATE INDEX business_expenses_supplier_idx ON public.business_expenses (supplier_id);
CREATE INDEX business_purchases_company_date_idx ON public.business_purchases (company_id, purchase_date DESC, id);
CREATE INDEX business_purchases_supplier_idx ON public.business_purchases (supplier_id);
CREATE INDEX business_purchase_installments_purchase_idx ON public.business_purchase_installments (purchase_id, number);
CREATE INDEX business_purchase_installments_due_idx ON public.business_purchase_installments (company_id, paid, due_date);

CREATE OR REPLACE FUNCTION public.redeem_business_access_key(_code text)
RETURNS public.business_companies
LANGUAGE plpgsql VOLATILE SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_code text := upper(regexp_replace(coalesce(_code, ''), '[^[:alnum:]]', '', 'g'));
  v_key public.business_access_keys;
  v_company public.business_companies;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Entre na sua conta para ativar a empresa.'; END IF;
  SELECT * INTO v_key FROM public.business_access_keys
    WHERE code = v_code AND active = true AND redeemed_at IS NULL
    FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Chave inválida, inativa ou já utilizada.'; END IF;
  INSERT INTO public.business_companies (user_id, access_key_id, name)
    VALUES (v_uid, v_key.id, v_key.company_name) RETURNING * INTO v_company;
  UPDATE public.business_access_keys
    SET redeemed_by = v_uid, redeemed_at = now(), company_id = v_company.id
    WHERE id = v_key.id;
  RETURN v_company;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.redeem_business_access_key(text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.redeem_business_access_key(text) TO authenticated, service_role;

CREATE TRIGGER business_companies_set_updated_at
  BEFORE UPDATE ON public.business_companies
  FOR EACH ROW EXECUTE FUNCTION public.tg_set_updated_at();