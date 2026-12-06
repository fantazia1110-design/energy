--
-- PostgreSQL database dump
--

-- Dumped from database version 16.4
-- Dumped by pg_dump version 16.4

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: formula_status; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.formula_status AS ENUM (
    'draft',
    'testing',
    'approved',
    'archived'
);


--
-- Name: invoice_status; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.invoice_status AS ENUM (
    'draft',
    'confirmed',
    'paid',
    'partially_paid',
    'cancelled'
);


--
-- Name: movement_type; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.movement_type AS ENUM (
    'purchase',
    'manual_add',
    'production_consumption',
    'sale',
    'return',
    'damaged',
    'expired',
    'adjustment',
    'transfer'
);


--
-- Name: payment_method; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.payment_method AS ENUM (
    'cash',
    'bank_transfer',
    'vodafone_cash',
    'instapay',
    'other'
);


--
-- Name: production_status; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.production_status AS ENUM (
    'draft',
    'planned',
    'in_progress',
    'quality_check',
    'completed',
    'cancelled'
);


--
-- Name: unit_type; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.unit_type AS ENUM (
    'weight',
    'volume',
    'piece',
    'percentage'
);


--
-- Name: user_role; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.user_role AS ENUM (
    'admin',
    'manager',
    'production_manager',
    'accountant',
    'warehouse_manager',
    'sales_manager',
    'user'
);


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: audit_logs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.audit_logs (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    organization_id uuid,
    user_id uuid,
    action character varying(50) NOT NULL,
    entity_type character varying(50) NOT NULL,
    entity_id uuid,
    old_data jsonb,
    new_data jsonb,
    ip_address character varying(50),
    user_agent text,
    created_at timestamp without time zone DEFAULT now() NOT NULL
);


--
-- Name: books; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.books (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    organization_id uuid,
    category_id uuid,
    title jsonb NOT NULL,
    description jsonb,
    author character varying(255),
    cover_image text,
    pdf_url text,
    page_count integer,
    is_free boolean DEFAULT true NOT NULL,
    price numeric(15,2) DEFAULT '0'::numeric,
    download_count integer DEFAULT 0,
    is_published boolean DEFAULT false NOT NULL,
    published_at timestamp without time zone,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL
);


--
-- Name: categories; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.categories (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    organization_id uuid,
    parent_id uuid,
    name jsonb NOT NULL,
    description jsonb,
    type character varying(50) NOT NULL,
    icon character varying(50),
    color character varying(20),
    sort_order integer DEFAULT 0,
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL
);


--
-- Name: customer_account_movements; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.customer_account_movements (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    customer_id uuid NOT NULL,
    movement_type character varying(20) NOT NULL,
    amount numeric(15,2) NOT NULL,
    balance_before numeric(15,2) NOT NULL,
    balance_after numeric(15,2) NOT NULL,
    reference_type character varying(50) NOT NULL,
    reference_id uuid NOT NULL,
    description text,
    created_at timestamp without time zone DEFAULT now() NOT NULL
);


--
-- Name: customers; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.customers (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    organization_id uuid,
    section character varying(20),
    code character varying(50),
    name jsonb NOT NULL,
    phone character varying(50),
    email character varying(255),
    address text,
    credit_limit numeric(15,2) DEFAULT '0'::numeric,
    balance numeric(15,2) DEFAULT '0'::numeric,
    total_purchases numeric(15,2) DEFAULT '0'::numeric,
    total_payments numeric(15,2) DEFAULT '0'::numeric,
    notes text,
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    emoji character varying(16),
    images jsonb DEFAULT '[]'::jsonb
);


--
-- Name: expenses; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.expenses (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    organization_id uuid,
    section character varying(20),
    category_id uuid,
    amount numeric(15,2) NOT NULL,
    expense_date timestamp without time zone DEFAULT now() NOT NULL,
    description text,
    reference_number character varying(100),
    payment_method public.payment_method,
    attachments jsonb DEFAULT '[]'::jsonb,
    created_by uuid,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    emoji character varying(16),
    images jsonb DEFAULT '[]'::jsonb
);


--
-- Name: formula_ingredients; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.formula_ingredients (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    formula_version_id uuid NOT NULL,
    raw_material_id uuid NOT NULL,
    percentage numeric(10,6) NOT NULL,
    quantity numeric(15,6) NOT NULL,
    unit_id uuid,
    sort_order integer DEFAULT 0,
    notes text,
    is_optional boolean DEFAULT false NOT NULL
);


--
-- Name: formula_steps; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.formula_steps (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    formula_version_id uuid NOT NULL,
    step_number integer NOT NULL,
    title jsonb NOT NULL,
    description jsonb,
    duration integer,
    temperature numeric(5,2),
    mixing_speed character varying(50),
    notes text,
    images jsonb DEFAULT '[]'::jsonb
);


--
-- Name: formula_versions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.formula_versions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    formula_id uuid NOT NULL,
    version integer NOT NULL,
    base_batch_size numeric(15,4) NOT NULL,
    batch_unit_id uuid,
    change_reason text,
    total_cost numeric(15,4),
    created_by uuid,
    created_at timestamp without time zone DEFAULT now() NOT NULL
);


--
-- Name: formulas; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.formulas (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    organization_id uuid,
    section character varying(20),
    code character varying(50),
    name jsonb NOT NULL,
    category_id uuid,
    description jsonb,
    base_batch_size numeric(15,4) NOT NULL,
    batch_unit_id uuid,
    target_ph numeric(5,2),
    target_viscosity character varying(50),
    notes text,
    safety_instructions text,
    storage_instructions text,
    packaging_instructions text,
    status public.formula_status DEFAULT 'draft'::public.formula_status NOT NULL,
    current_version integer DEFAULT 1 NOT NULL,
    created_by uuid,
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    emoji character varying(16),
    images jsonb DEFAULT '[]'::jsonb
);


--
-- Name: inventory_movements; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.inventory_movements (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    organization_id uuid,
    item_type character varying(20) NOT NULL,
    item_id uuid NOT NULL,
    movement_type public.movement_type NOT NULL,
    quantity numeric(15,4) NOT NULL,
    unit_id uuid,
    quantity_before numeric(15,4) NOT NULL,
    quantity_after numeric(15,4) NOT NULL,
    reference_type character varying(50),
    reference_id uuid,
    notes text,
    created_by uuid,
    created_at timestamp without time zone DEFAULT now() NOT NULL
);


--
-- Name: invoice_items; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.invoice_items (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    invoice_id uuid NOT NULL,
    product_id uuid NOT NULL,
    quantity numeric(15,4) NOT NULL,
    unit_price numeric(15,4) NOT NULL,
    discount_amount numeric(15,2) DEFAULT '0'::numeric,
    total numeric(15,2) NOT NULL,
    cost_at_time numeric(15,4),
    notes text
);


--
-- Name: invoices; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.invoices (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    organization_id uuid,
    section character varying(20),
    invoice_number character varying(50) NOT NULL,
    customer_id uuid NOT NULL,
    invoice_date timestamp without time zone DEFAULT now() NOT NULL,
    due_date timestamp without time zone,
    subtotal numeric(15,2) DEFAULT '0'::numeric,
    discount_amount numeric(15,2) DEFAULT '0'::numeric,
    discount_percentage numeric(5,2) DEFAULT '0'::numeric,
    tax_amount numeric(15,2) DEFAULT '0'::numeric,
    tax_percentage numeric(5,2) DEFAULT '0'::numeric,
    total numeric(15,2) DEFAULT '0'::numeric,
    paid_amount numeric(15,2) DEFAULT '0'::numeric,
    remaining_amount numeric(15,2) DEFAULT '0'::numeric,
    status public.invoice_status DEFAULT 'draft'::public.invoice_status NOT NULL,
    notes text,
    created_by uuid,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    emoji character varying(16),
    images jsonb DEFAULT '[]'::jsonb
);


--
-- Name: lessons; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.lessons (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    organization_id uuid,
    category_id uuid,
    title jsonb NOT NULL,
    introduction jsonb,
    materials_description jsonb,
    formula_id uuid,
    manufacturing_steps jsonb,
    temperature character varying(50),
    mixing_time character varying(50),
    target_ph character varying(20),
    common_mistakes jsonb,
    tips jsonb,
    safety_instructions jsonb,
    images jsonb DEFAULT '[]'::jsonb,
    video_url text,
    attachments jsonb DEFAULT '[]'::jsonb,
    sort_order integer DEFAULT 0,
    is_published boolean DEFAULT false NOT NULL,
    is_free boolean DEFAULT true NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL
);


--
-- Name: notifications; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.notifications (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    organization_id uuid,
    user_id uuid,
    title jsonb NOT NULL,
    body jsonb,
    type character varying(50) NOT NULL,
    reference_type character varying(50),
    reference_id uuid,
    is_read boolean DEFAULT false NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL
);


--
-- Name: organizations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.organizations (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name jsonb NOT NULL,
    logo text,
    address text,
    phone character varying(50),
    email character varying(255),
    currency character varying(10) DEFAULT 'EGP'::character varying,
    tax_number character varying(50),
    settings jsonb DEFAULT '{}'::jsonb,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL
);


--
-- Name: packaging; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.packaging (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    organization_id uuid,
    code character varying(50),
    name jsonb NOT NULL,
    type character varying(50),
    capacity numeric(15,4),
    capacity_unit_id uuid,
    current_price numeric(15,4) DEFAULT '0'::numeric,
    current_quantity numeric(15,4) DEFAULT '0'::numeric,
    min_stock numeric(15,4) DEFAULT '0'::numeric,
    supplier_id uuid,
    images jsonb DEFAULT '[]'::jsonb,
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL
);


--
-- Name: payments; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.payments (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    organization_id uuid,
    customer_id uuid NOT NULL,
    invoice_id uuid,
    amount numeric(15,2) NOT NULL,
    payment_method public.payment_method NOT NULL,
    payment_date timestamp without time zone DEFAULT now() NOT NULL,
    reference_number character varying(100),
    notes text,
    created_by uuid,
    created_at timestamp without time zone DEFAULT now() NOT NULL
);


--
-- Name: production_batches; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.production_batches (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    organization_id uuid,
    section character varying(20),
    batch_number character varying(50) NOT NULL,
    product_id uuid NOT NULL,
    formula_version_id uuid,
    planned_quantity numeric(15,4) NOT NULL,
    actual_quantity numeric(15,4),
    unit_id uuid,
    wastage numeric(15,4) DEFAULT '0'::numeric,
    wastage_reason text,
    status public.production_status DEFAULT 'draft'::public.production_status NOT NULL,
    planned_start_date timestamp without time zone,
    planned_end_date timestamp without time zone,
    actual_start_date timestamp without time zone,
    actual_end_date timestamp without time zone,
    raw_materials_cost numeric(15,4) DEFAULT '0'::numeric,
    packaging_cost numeric(15,4) DEFAULT '0'::numeric,
    labor_cost numeric(15,4) DEFAULT '0'::numeric,
    electricity_cost numeric(15,4) DEFAULT '0'::numeric,
    water_cost numeric(15,4) DEFAULT '0'::numeric,
    transport_cost numeric(15,4) DEFAULT '0'::numeric,
    overhead_cost numeric(15,4) DEFAULT '0'::numeric,
    other_costs numeric(15,4) DEFAULT '0'::numeric,
    total_cost numeric(15,4) DEFAULT '0'::numeric,
    cost_per_unit numeric(15,4) DEFAULT '0'::numeric,
    notes text,
    quality_notes text,
    created_by uuid,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    emoji character varying(16),
    images jsonb DEFAULT '[]'::jsonb
);


--
-- Name: production_consumption; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.production_consumption (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    batch_id uuid NOT NULL,
    raw_material_id uuid NOT NULL,
    planned_quantity numeric(15,6) NOT NULL,
    actual_quantity numeric(15,6),
    unit_id uuid,
    price_at_time numeric(15,4) NOT NULL,
    total_cost numeric(15,4),
    notes text
);


--
-- Name: products; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.products (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    organization_id uuid,
    section character varying(20),
    code character varying(50),
    sku character varying(100),
    name jsonb NOT NULL,
    category_id uuid,
    formula_id uuid,
    formula_version_id uuid,
    description jsonb,
    package_size numeric(15,4),
    package_unit_id uuid,
    packaging_id uuid,
    production_cost numeric(15,4) DEFAULT '0'::numeric,
    wholesale_price numeric(15,4) DEFAULT '0'::numeric,
    retail_price numeric(15,4) DEFAULT '0'::numeric,
    current_quantity numeric(15,4) DEFAULT '0'::numeric,
    reserved_quantity numeric(15,4) DEFAULT '0'::numeric,
    min_stock numeric(15,4) DEFAULT '0'::numeric,
    images jsonb DEFAULT '[]'::jsonb,
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    emoji character varying(16)
);


--
-- Name: raw_material_prices; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.raw_material_prices (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    raw_material_id uuid NOT NULL,
    price numeric(15,4) NOT NULL,
    effective_date timestamp without time zone NOT NULL,
    supplier_id uuid,
    notes text,
    created_by uuid,
    created_at timestamp without time zone DEFAULT now() NOT NULL
);


--
-- Name: raw_materials; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.raw_materials (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    organization_id uuid,
    section character varying(20),
    code character varying(50),
    name jsonb NOT NULL,
    scientific_name character varying(255),
    inci_name character varying(255),
    category_id uuid,
    supplier_id uuid,
    unit_id uuid,
    function jsonb,
    description jsonb,
    usages jsonb,
    current_price numeric(15,4) DEFAULT '0'::numeric,
    current_quantity numeric(15,4) DEFAULT '0'::numeric,
    reserved_quantity numeric(15,4) DEFAULT '0'::numeric,
    min_stock numeric(15,4) DEFAULT '0'::numeric,
    max_stock numeric(15,4),
    storage_conditions text,
    safety_instructions text,
    warnings text,
    images jsonb DEFAULT '[]'::jsonb,
    documents jsonb DEFAULT '[]'::jsonb,
    substitutes jsonb DEFAULT '[]'::jsonb,
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    emoji character varying(16),
    sort_order integer
);


--
-- Name: settings; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.settings (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    organization_id uuid,
    key character varying(100) NOT NULL,
    value jsonb,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL
);


--
-- Name: suppliers; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.suppliers (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    organization_id uuid,
    section character varying(20),
    code character varying(50),
    name jsonb NOT NULL,
    contact_person character varying(255),
    phone character varying(50),
    email character varying(255),
    address text,
    notes text,
    balance numeric(15,2) DEFAULT '0'::numeric,
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    supplier_type character varying(20) DEFAULT 'raw_materials'::character varying,
    emoji character varying(16),
    images jsonb DEFAULT '[]'::jsonb
);


--
-- Name: units; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.units (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    organization_id uuid,
    name jsonb NOT NULL,
    symbol character varying(20) NOT NULL,
    type public.unit_type NOT NULL,
    base_unit uuid,
    conversion_factor numeric(15,6) DEFAULT '1'::numeric,
    is_base boolean DEFAULT false NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL
);


--
-- Name: currencies; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS public.currencies (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    organization_id uuid,
    code character varying(10) NOT NULL,
    name jsonb NOT NULL,
    symbol character varying(20) NOT NULL,
    rate numeric(20,6) DEFAULT '1'::numeric NOT NULL,
    is_default boolean DEFAULT false NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    sort_order integer DEFAULT 0,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    CONSTRAINT currencies_code_key UNIQUE (code)
);


--
-- Name: users; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.users (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    organization_id uuid,
    email character varying(255) NOT NULL,
    password_hash text,
    name jsonb NOT NULL,
    phone character varying(50),
    role public.user_role DEFAULT 'user'::public.user_role NOT NULL,
    permissions jsonb DEFAULT '[]'::jsonb,
    is_active boolean DEFAULT true NOT NULL,
    last_login timestamp without time zone,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL
);


--
-- Name: audit_logs audit_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.audit_logs
    ADD CONSTRAINT audit_logs_pkey PRIMARY KEY (id);


--
-- Name: books books_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.books
    ADD CONSTRAINT books_pkey PRIMARY KEY (id);


--
-- Name: categories categories_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.categories
    ADD CONSTRAINT categories_pkey PRIMARY KEY (id);


--
-- Name: customer_account_movements customer_account_movements_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.customer_account_movements
    ADD CONSTRAINT customer_account_movements_pkey PRIMARY KEY (id);


--
-- Name: customers customers_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.customers
    ADD CONSTRAINT customers_pkey PRIMARY KEY (id);


--
-- Name: expenses expenses_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.expenses
    ADD CONSTRAINT expenses_pkey PRIMARY KEY (id);


--
-- Name: formula_ingredients formula_ingredients_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.formula_ingredients
    ADD CONSTRAINT formula_ingredients_pkey PRIMARY KEY (id);


--
-- Name: formula_steps formula_steps_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.formula_steps
    ADD CONSTRAINT formula_steps_pkey PRIMARY KEY (id);


--
-- Name: formula_versions formula_versions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.formula_versions
    ADD CONSTRAINT formula_versions_pkey PRIMARY KEY (id);


--
-- Name: formulas formulas_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.formulas
    ADD CONSTRAINT formulas_pkey PRIMARY KEY (id);


--
-- Name: inventory_movements inventory_movements_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.inventory_movements
    ADD CONSTRAINT inventory_movements_pkey PRIMARY KEY (id);


--
-- Name: invoice_items invoice_items_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.invoice_items
    ADD CONSTRAINT invoice_items_pkey PRIMARY KEY (id);


--
-- Name: invoices invoices_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.invoices
    ADD CONSTRAINT invoices_pkey PRIMARY KEY (id);


--
-- Name: lessons lessons_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lessons
    ADD CONSTRAINT lessons_pkey PRIMARY KEY (id);


--
-- Name: notifications notifications_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT notifications_pkey PRIMARY KEY (id);


--
-- Name: organizations organizations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.organizations
    ADD CONSTRAINT organizations_pkey PRIMARY KEY (id);


--
-- Name: packaging packaging_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.packaging
    ADD CONSTRAINT packaging_pkey PRIMARY KEY (id);


--
-- Name: payments payments_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payments
    ADD CONSTRAINT payments_pkey PRIMARY KEY (id);


--
-- Name: production_batches production_batches_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.production_batches
    ADD CONSTRAINT production_batches_pkey PRIMARY KEY (id);


--
-- Name: production_consumption production_consumption_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.production_consumption
    ADD CONSTRAINT production_consumption_pkey PRIMARY KEY (id);


--
-- Name: products products_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.products
    ADD CONSTRAINT products_pkey PRIMARY KEY (id);


--
-- Name: raw_material_prices raw_material_prices_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.raw_material_prices
    ADD CONSTRAINT raw_material_prices_pkey PRIMARY KEY (id);


--
-- Name: raw_materials raw_materials_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.raw_materials
    ADD CONSTRAINT raw_materials_pkey PRIMARY KEY (id);


--
-- Name: settings settings_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.settings
    ADD CONSTRAINT settings_pkey PRIMARY KEY (id);


--
-- Name: suppliers suppliers_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.suppliers
    ADD CONSTRAINT suppliers_pkey PRIMARY KEY (id);


--
-- Name: units units_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.units
    ADD CONSTRAINT units_pkey PRIMARY KEY (id);


--
-- Name: users users_email_unique; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_unique UNIQUE (email);


--
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- Name: audit_logs audit_logs_organization_id_organizations_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.audit_logs
    ADD CONSTRAINT audit_logs_organization_id_organizations_id_fk FOREIGN KEY (organization_id) REFERENCES public.organizations(id);


--
-- Name: audit_logs audit_logs_user_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.audit_logs
    ADD CONSTRAINT audit_logs_user_id_users_id_fk FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: books books_category_id_categories_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.books
    ADD CONSTRAINT books_category_id_categories_id_fk FOREIGN KEY (category_id) REFERENCES public.categories(id);


--
-- Name: books books_organization_id_organizations_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.books
    ADD CONSTRAINT books_organization_id_organizations_id_fk FOREIGN KEY (organization_id) REFERENCES public.organizations(id);


--
-- Name: categories categories_organization_id_organizations_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.categories
    ADD CONSTRAINT categories_organization_id_organizations_id_fk FOREIGN KEY (organization_id) REFERENCES public.organizations(id);


--
-- Name: customer_account_movements customer_account_movements_customer_id_customers_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.customer_account_movements
    ADD CONSTRAINT customer_account_movements_customer_id_customers_id_fk FOREIGN KEY (customer_id) REFERENCES public.customers(id);


--
-- Name: customers customers_organization_id_organizations_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.customers
    ADD CONSTRAINT customers_organization_id_organizations_id_fk FOREIGN KEY (organization_id) REFERENCES public.organizations(id);


--
-- Name: expenses expenses_category_id_categories_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.expenses
    ADD CONSTRAINT expenses_category_id_categories_id_fk FOREIGN KEY (category_id) REFERENCES public.categories(id);


--
-- Name: expenses expenses_created_by_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.expenses
    ADD CONSTRAINT expenses_created_by_users_id_fk FOREIGN KEY (created_by) REFERENCES public.users(id);


--
-- Name: expenses expenses_organization_id_organizations_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.expenses
    ADD CONSTRAINT expenses_organization_id_organizations_id_fk FOREIGN KEY (organization_id) REFERENCES public.organizations(id);


--
-- Name: formula_ingredients formula_ingredients_formula_version_id_formula_versions_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.formula_ingredients
    ADD CONSTRAINT formula_ingredients_formula_version_id_formula_versions_id_fk FOREIGN KEY (formula_version_id) REFERENCES public.formula_versions(id);


--
-- Name: formula_ingredients formula_ingredients_raw_material_id_raw_materials_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.formula_ingredients
    ADD CONSTRAINT formula_ingredients_raw_material_id_raw_materials_id_fk FOREIGN KEY (raw_material_id) REFERENCES public.raw_materials(id);


--
-- Name: formula_ingredients formula_ingredients_unit_id_units_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.formula_ingredients
    ADD CONSTRAINT formula_ingredients_unit_id_units_id_fk FOREIGN KEY (unit_id) REFERENCES public.units(id);


--
-- Name: formula_steps formula_steps_formula_version_id_formula_versions_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.formula_steps
    ADD CONSTRAINT formula_steps_formula_version_id_formula_versions_id_fk FOREIGN KEY (formula_version_id) REFERENCES public.formula_versions(id);


--
-- Name: formula_versions formula_versions_batch_unit_id_units_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.formula_versions
    ADD CONSTRAINT formula_versions_batch_unit_id_units_id_fk FOREIGN KEY (batch_unit_id) REFERENCES public.units(id);


--
-- Name: formula_versions formula_versions_created_by_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.formula_versions
    ADD CONSTRAINT formula_versions_created_by_users_id_fk FOREIGN KEY (created_by) REFERENCES public.users(id);


--
-- Name: formula_versions formula_versions_formula_id_formulas_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.formula_versions
    ADD CONSTRAINT formula_versions_formula_id_formulas_id_fk FOREIGN KEY (formula_id) REFERENCES public.formulas(id);


--
-- Name: formulas formulas_batch_unit_id_units_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.formulas
    ADD CONSTRAINT formulas_batch_unit_id_units_id_fk FOREIGN KEY (batch_unit_id) REFERENCES public.units(id);


--
-- Name: formulas formulas_category_id_categories_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.formulas
    ADD CONSTRAINT formulas_category_id_categories_id_fk FOREIGN KEY (category_id) REFERENCES public.categories(id);


--
-- Name: formulas formulas_created_by_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.formulas
    ADD CONSTRAINT formulas_created_by_users_id_fk FOREIGN KEY (created_by) REFERENCES public.users(id);


--
-- Name: formulas formulas_organization_id_organizations_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.formulas
    ADD CONSTRAINT formulas_organization_id_organizations_id_fk FOREIGN KEY (organization_id) REFERENCES public.organizations(id);


--
-- Name: inventory_movements inventory_movements_created_by_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.inventory_movements
    ADD CONSTRAINT inventory_movements_created_by_users_id_fk FOREIGN KEY (created_by) REFERENCES public.users(id);


--
-- Name: inventory_movements inventory_movements_organization_id_organizations_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.inventory_movements
    ADD CONSTRAINT inventory_movements_organization_id_organizations_id_fk FOREIGN KEY (organization_id) REFERENCES public.organizations(id);


--
-- Name: inventory_movements inventory_movements_unit_id_units_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.inventory_movements
    ADD CONSTRAINT inventory_movements_unit_id_units_id_fk FOREIGN KEY (unit_id) REFERENCES public.units(id);


--
-- Name: invoice_items invoice_items_invoice_id_invoices_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.invoice_items
    ADD CONSTRAINT invoice_items_invoice_id_invoices_id_fk FOREIGN KEY (invoice_id) REFERENCES public.invoices(id);


--
-- Name: invoice_items invoice_items_product_id_products_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.invoice_items
    ADD CONSTRAINT invoice_items_product_id_products_id_fk FOREIGN KEY (product_id) REFERENCES public.products(id);


--
-- Name: invoices invoices_created_by_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.invoices
    ADD CONSTRAINT invoices_created_by_users_id_fk FOREIGN KEY (created_by) REFERENCES public.users(id);


--
-- Name: invoices invoices_customer_id_customers_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.invoices
    ADD CONSTRAINT invoices_customer_id_customers_id_fk FOREIGN KEY (customer_id) REFERENCES public.customers(id);


--
-- Name: invoices invoices_organization_id_organizations_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.invoices
    ADD CONSTRAINT invoices_organization_id_organizations_id_fk FOREIGN KEY (organization_id) REFERENCES public.organizations(id);


--
-- Name: lessons lessons_category_id_categories_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lessons
    ADD CONSTRAINT lessons_category_id_categories_id_fk FOREIGN KEY (category_id) REFERENCES public.categories(id);


--
-- Name: lessons lessons_formula_id_formulas_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lessons
    ADD CONSTRAINT lessons_formula_id_formulas_id_fk FOREIGN KEY (formula_id) REFERENCES public.formulas(id);


--
-- Name: lessons lessons_organization_id_organizations_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lessons
    ADD CONSTRAINT lessons_organization_id_organizations_id_fk FOREIGN KEY (organization_id) REFERENCES public.organizations(id);


--
-- Name: notifications notifications_organization_id_organizations_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT notifications_organization_id_organizations_id_fk FOREIGN KEY (organization_id) REFERENCES public.organizations(id);


--
-- Name: notifications notifications_user_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT notifications_user_id_users_id_fk FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: packaging packaging_capacity_unit_id_units_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.packaging
    ADD CONSTRAINT packaging_capacity_unit_id_units_id_fk FOREIGN KEY (capacity_unit_id) REFERENCES public.units(id);


--
-- Name: packaging packaging_organization_id_organizations_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.packaging
    ADD CONSTRAINT packaging_organization_id_organizations_id_fk FOREIGN KEY (organization_id) REFERENCES public.organizations(id);


--
-- Name: packaging packaging_supplier_id_suppliers_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.packaging
    ADD CONSTRAINT packaging_supplier_id_suppliers_id_fk FOREIGN KEY (supplier_id) REFERENCES public.suppliers(id);


--
-- Name: payments payments_created_by_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payments
    ADD CONSTRAINT payments_created_by_users_id_fk FOREIGN KEY (created_by) REFERENCES public.users(id);


--
-- Name: payments payments_customer_id_customers_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payments
    ADD CONSTRAINT payments_customer_id_customers_id_fk FOREIGN KEY (customer_id) REFERENCES public.customers(id);


--
-- Name: payments payments_invoice_id_invoices_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payments
    ADD CONSTRAINT payments_invoice_id_invoices_id_fk FOREIGN KEY (invoice_id) REFERENCES public.invoices(id);


--
-- Name: payments payments_organization_id_organizations_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payments
    ADD CONSTRAINT payments_organization_id_organizations_id_fk FOREIGN KEY (organization_id) REFERENCES public.organizations(id);


--
-- Name: production_batches production_batches_created_by_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.production_batches
    ADD CONSTRAINT production_batches_created_by_users_id_fk FOREIGN KEY (created_by) REFERENCES public.users(id);


--
-- Name: production_batches production_batches_formula_version_id_formula_versions_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.production_batches
    ADD CONSTRAINT production_batches_formula_version_id_formula_versions_id_fk FOREIGN KEY (formula_version_id) REFERENCES public.formula_versions(id);


--
-- Name: production_batches production_batches_organization_id_organizations_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.production_batches
    ADD CONSTRAINT production_batches_organization_id_organizations_id_fk FOREIGN KEY (organization_id) REFERENCES public.organizations(id);


--
-- Name: production_batches production_batches_product_id_products_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.production_batches
    ADD CONSTRAINT production_batches_product_id_products_id_fk FOREIGN KEY (product_id) REFERENCES public.products(id);


--
-- Name: production_batches production_batches_unit_id_units_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.production_batches
    ADD CONSTRAINT production_batches_unit_id_units_id_fk FOREIGN KEY (unit_id) REFERENCES public.units(id);


--
-- Name: production_consumption production_consumption_batch_id_production_batches_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.production_consumption
    ADD CONSTRAINT production_consumption_batch_id_production_batches_id_fk FOREIGN KEY (batch_id) REFERENCES public.production_batches(id);


--
-- Name: production_consumption production_consumption_raw_material_id_raw_materials_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.production_consumption
    ADD CONSTRAINT production_consumption_raw_material_id_raw_materials_id_fk FOREIGN KEY (raw_material_id) REFERENCES public.raw_materials(id);


--
-- Name: production_consumption production_consumption_unit_id_units_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.production_consumption
    ADD CONSTRAINT production_consumption_unit_id_units_id_fk FOREIGN KEY (unit_id) REFERENCES public.units(id);


--
-- Name: products products_category_id_categories_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.products
    ADD CONSTRAINT products_category_id_categories_id_fk FOREIGN KEY (category_id) REFERENCES public.categories(id);


--
-- Name: products products_formula_id_formulas_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.products
    ADD CONSTRAINT products_formula_id_formulas_id_fk FOREIGN KEY (formula_id) REFERENCES public.formulas(id);


--
-- Name: products products_formula_version_id_formula_versions_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.products
    ADD CONSTRAINT products_formula_version_id_formula_versions_id_fk FOREIGN KEY (formula_version_id) REFERENCES public.formula_versions(id);


--
-- Name: products products_organization_id_organizations_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.products
    ADD CONSTRAINT products_organization_id_organizations_id_fk FOREIGN KEY (organization_id) REFERENCES public.organizations(id);


--
-- Name: products products_package_unit_id_units_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.products
    ADD CONSTRAINT products_package_unit_id_units_id_fk FOREIGN KEY (package_unit_id) REFERENCES public.units(id);


--
-- Name: products products_packaging_id_packaging_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.products
    ADD CONSTRAINT products_packaging_id_packaging_id_fk FOREIGN KEY (packaging_id) REFERENCES public.packaging(id);


--
-- Name: raw_material_prices raw_material_prices_created_by_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.raw_material_prices
    ADD CONSTRAINT raw_material_prices_created_by_users_id_fk FOREIGN KEY (created_by) REFERENCES public.users(id);


--
-- Name: raw_material_prices raw_material_prices_raw_material_id_raw_materials_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.raw_material_prices
    ADD CONSTRAINT raw_material_prices_raw_material_id_raw_materials_id_fk FOREIGN KEY (raw_material_id) REFERENCES public.raw_materials(id);


--
-- Name: raw_material_prices raw_material_prices_supplier_id_suppliers_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.raw_material_prices
    ADD CONSTRAINT raw_material_prices_supplier_id_suppliers_id_fk FOREIGN KEY (supplier_id) REFERENCES public.suppliers(id);


--
-- Name: raw_materials raw_materials_category_id_categories_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.raw_materials
    ADD CONSTRAINT raw_materials_category_id_categories_id_fk FOREIGN KEY (category_id) REFERENCES public.categories(id);


--
-- Name: raw_materials raw_materials_organization_id_organizations_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.raw_materials
    ADD CONSTRAINT raw_materials_organization_id_organizations_id_fk FOREIGN KEY (organization_id) REFERENCES public.organizations(id);


--
-- Name: raw_materials raw_materials_supplier_id_suppliers_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.raw_materials
    ADD CONSTRAINT raw_materials_supplier_id_suppliers_id_fk FOREIGN KEY (supplier_id) REFERENCES public.suppliers(id);


--
-- Name: raw_materials raw_materials_unit_id_units_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.raw_materials
    ADD CONSTRAINT raw_materials_unit_id_units_id_fk FOREIGN KEY (unit_id) REFERENCES public.units(id);


--
-- Name: settings settings_organization_id_organizations_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.settings
    ADD CONSTRAINT settings_organization_id_organizations_id_fk FOREIGN KEY (organization_id) REFERENCES public.organizations(id);


--
-- Name: suppliers suppliers_organization_id_organizations_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.suppliers
    ADD CONSTRAINT suppliers_organization_id_organizations_id_fk FOREIGN KEY (organization_id) REFERENCES public.organizations(id);


--
-- Name: units units_organization_id_organizations_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.units
    ADD CONSTRAINT units_organization_id_organizations_id_fk FOREIGN KEY (organization_id) REFERENCES public.organizations(id);


--
-- Name: users users_organization_id_organizations_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_organization_id_organizations_id_fk FOREIGN KEY (organization_id) REFERENCES public.organizations(id);


--
-- PostgreSQL database dump complete
--

