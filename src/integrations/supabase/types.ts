export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      access_keys: {
        Row: {
          active: boolean
          code: string
          created_at: string
          created_by: string | null
          days: number | null
          id: string
          kind: string
          note: string | null
          redeemed_at: string | null
          redeemed_by: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          code: string
          created_at?: string
          created_by?: string | null
          days?: number | null
          id?: string
          kind?: string
          note?: string | null
          redeemed_at?: string | null
          redeemed_by?: string | null
          updated_at?: string
        }
        Update: {
          active?: boolean
          code?: string
          created_at?: string
          created_by?: string | null
          days?: number | null
          id?: string
          kind?: string
          note?: string | null
          redeemed_at?: string | null
          redeemed_by?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      baby_expenses: {
        Row: {
          amount: number
          category_id: string | null
          created_at: string
          date: string
          essential: string
          id: string
          name: string
          payment_method: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount?: number
          category_id?: string | null
          created_at?: string
          date?: string
          essential?: string
          id?: string
          name: string
          payment_method?: string
          user_id: string
        }
        Update: {
          amount?: number
          category_id?: string | null
          created_at?: string
          date?: string
          essential?: string
          id?: string
          name?: string
          payment_method?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "baby_expenses_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      baby_savings: {
        Row: {
          amount: number
          created_at: string
          id: string
          month: string
          note: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount?: number
          created_at?: string
          id?: string
          month: string
          note?: string | null
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          month?: string
          note?: string | null
          user_id?: string
        }
        Relationships: []
      }
      banks: {
        Row: {
          account_balance: number
          color: string
          created_at: string
          icon: string | null
          id: string
          name: string
          note: string | null
          saved_amount: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          account_balance?: number
          color?: string
          created_at?: string
          icon?: string | null
          id?: string
          name: string
          note?: string | null
          saved_amount?: number
          user_id: string
        }
        Update: {
          account_balance?: number
          color?: string
          created_at?: string
          icon?: string | null
          id?: string
          name?: string
          note?: string | null
          saved_amount?: number
          user_id?: string
        }
        Relationships: []
      }
      business_access_keys: {
        Row: {
          active: boolean
          code: string
          company_id: string | null
          company_name: string
          created_at: string
          created_by: string
          id: string
          redeemed_at: string | null
          redeemed_by: string | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          code: string
          company_id?: string | null
          company_name: string
          created_at?: string
          created_by: string
          id?: string
          redeemed_at?: string | null
          redeemed_by?: string | null
        }
        Update: {
          active?: boolean
          code?: string
          company_id?: string | null
          company_name?: string
          created_at?: string
          created_by?: string
          id?: string
          redeemed_at?: string | null
          redeemed_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "business_access_keys_company_fk"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "business_companies"
            referencedColumns: ["id"]
          },
        ]
      }
      business_clients: {
        Row: {
          company_id: string
          contact: string | null
          cpf: string | null
          created_at: string
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          contact?: string | null
          cpf?: string | null
          created_at?: string
          id?: string
          name: string
        }
        Update: {
          company_id?: string
          contact?: string | null
          cpf?: string | null
          created_at?: string
          id?: string
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "business_clients_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "business_companies"
            referencedColumns: ["id"]
          },
        ]
      }
      business_companies: {
        Row: {
          access_key_id: string | null
          created_at: string
          id: string
          logo_path: string | null
          name: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          access_key_id?: string | null
          created_at?: string
          id?: string
          logo_path?: string | null
          name: string
          updated_at?: string
          user_id: string
        }
        Update: {
          access_key_id?: string | null
          created_at?: string
          id?: string
          logo_path?: string | null
          name?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "business_companies_access_key_id_fkey"
            columns: ["access_key_id"]
            isOneToOne: true
            referencedRelation: "business_access_keys"
            referencedColumns: ["id"]
          },
        ]
      }
      business_expenses: {
        Row: {
          amount: number
          company_id: string
          created_at: string
          expense_date: string
          id: string
          kind: string
          name: string
          notes: string | null
          supplier_id: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          company_id: string
          created_at?: string
          expense_date: string
          id?: string
          kind: string
          name: string
          notes?: string | null
          supplier_id?: string | null
        }
        Update: {
          amount?: number
          company_id?: string
          created_at?: string
          expense_date?: string
          id?: string
          kind?: string
          name?: string
          notes?: string | null
          supplier_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "business_expenses_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "business_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "business_expenses_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "business_suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      business_products: {
        Row: {
          active: boolean
          company_id: string
          created_at: string
          id: string
          name: string
          price: number
          purchase_price: number | null
          stock_quantity: number | null
          unit: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          company_id: string
          created_at?: string
          id?: string
          name: string
          price: number
          purchase_price?: number | null
          stock_quantity?: number | null
          unit?: string
        }
        Update: {
          active?: boolean
          company_id?: string
          created_at?: string
          id?: string
          name?: string
          price?: number
          purchase_price?: number | null
          stock_quantity?: number | null
          unit?: string
        }
        Relationships: [
          {
            foreignKeyName: "business_products_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "business_companies"
            referencedColumns: ["id"]
          },
        ]
      }
      business_purchase_installments: {
        Row: {
          amount: number
          company_id: string
          created_at: string
          due_date: string
          id: string
          number: number
          paid: boolean
          paid_date: string | null
          purchase_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          company_id: string
          created_at?: string
          due_date: string
          id?: string
          number: number
          paid?: boolean
          paid_date?: string | null
          purchase_id: string
        }
        Update: {
          amount?: number
          company_id?: string
          created_at?: string
          due_date?: string
          id?: string
          number?: number
          paid?: boolean
          paid_date?: string | null
          purchase_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "business_purchase_installments_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "business_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "business_purchase_installments_company_id_purchase_id_fkey"
            columns: ["company_id", "purchase_id"]
            isOneToOne: false
            referencedRelation: "business_purchases"
            referencedColumns: ["company_id", "id"]
          },
        ]
      }
      business_purchases: {
        Row: {
          company_id: string
          created_at: string
          id: string
          installments_total: number
          notes: string | null
          purchase_date: string
          supplier_id: string
          total_amount: number
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          id?: string
          installments_total?: number
          notes?: string | null
          purchase_date: string
          supplier_id: string
          total_amount: number
        }
        Update: {
          company_id?: string
          created_at?: string
          id?: string
          installments_total?: number
          notes?: string | null
          purchase_date?: string
          supplier_id?: string
          total_amount?: number
        }
        Relationships: [
          {
            foreignKeyName: "business_purchases_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "business_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "business_purchases_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "business_suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      business_sale_installments: {
        Row: {
          amount: number
          company_id: string
          created_at: string
          due_date: string
          id: string
          number: number
          received: boolean
          received_date: string | null
          sale_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          company_id: string
          created_at?: string
          due_date: string
          id?: string
          number: number
          received?: boolean
          received_date?: string | null
          sale_id: string
        }
        Update: {
          amount?: number
          company_id?: string
          created_at?: string
          due_date?: string
          id?: string
          number?: number
          received?: boolean
          received_date?: string | null
          sale_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "business_sale_installments_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "business_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "business_sale_installments_company_id_sale_id_fkey"
            columns: ["company_id", "sale_id"]
            isOneToOne: false
            referencedRelation: "business_sales"
            referencedColumns: ["company_id", "id"]
          },
        ]
      }
      business_sale_items: {
        Row: {
          company_id: string
          created_at: string
          id: string
          product_id: string
          product_name: string
          purchase_unit_price: number | null
          quantity: number
          sale_id: string
          unit_price: number
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          id?: string
          product_id: string
          product_name: string
          purchase_unit_price?: number | null
          quantity: number
          sale_id: string
          unit_price: number
        }
        Update: {
          company_id?: string
          created_at?: string
          id?: string
          product_id?: string
          product_name?: string
          purchase_unit_price?: number | null
          quantity?: number
          sale_id?: string
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "business_sale_items_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "business_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "business_sale_items_company_id_sale_id_fkey"
            columns: ["company_id", "sale_id"]
            isOneToOne: false
            referencedRelation: "business_sales"
            referencedColumns: ["company_id", "id"]
          },
          {
            foreignKeyName: "business_sale_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "business_products"
            referencedColumns: ["id"]
          },
        ]
      }
      business_sales: {
        Row: {
          client_id: string
          company_id: string
          created_at: string
          id: string
          installments_total: number
          notes: string | null
          payment_method: string
          sale_date: string
          total_amount: number
        }
        ComputedFields: never
        Insert: {
          client_id: string
          company_id: string
          created_at?: string
          id?: string
          installments_total?: number
          notes?: string | null
          payment_method: string
          sale_date: string
          total_amount: number
        }
        Update: {
          client_id?: string
          company_id?: string
          created_at?: string
          id?: string
          installments_total?: number
          notes?: string | null
          payment_method?: string
          sale_date?: string
          total_amount?: number
        }
        Relationships: [
          {
            foreignKeyName: "business_sales_company_id_client_id_fkey"
            columns: ["company_id", "client_id"]
            isOneToOne: false
            referencedRelation: "business_clients"
            referencedColumns: ["company_id", "id"]
          },
          {
            foreignKeyName: "business_sales_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "business_companies"
            referencedColumns: ["id"]
          },
        ]
      }
      business_suppliers: {
        Row: {
          company_id: string
          contact: string
          created_at: string
          id: string
          name: string
          notes: string | null
          product_name: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          contact: string
          created_at?: string
          id?: string
          name: string
          notes?: string | null
          product_name: string
        }
        Update: {
          company_id?: string
          contact?: string
          created_at?: string
          id?: string
          name?: string
          notes?: string | null
          product_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "business_suppliers_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "business_companies"
            referencedColumns: ["id"]
          },
        ]
      }
      cards: {
        Row: {
          closing_day: number
          color: string
          created_at: string
          due_day: number
          id: string
          limit_amount: number
          name: string
          used_manual: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          closing_day?: number
          color?: string
          created_at?: string
          due_day?: number
          id?: string
          limit_amount?: number
          name: string
          used_manual?: number
          user_id: string
        }
        Update: {
          closing_day?: number
          color?: string
          created_at?: string
          due_day?: number
          id?: string
          limit_amount?: number
          name?: string
          used_manual?: number
          user_id?: string
        }
        Relationships: []
      }
      categories: {
        Row: {
          budget_group: string | null
          color: string
          created_at: string
          icon: string | null
          id: string
          kind: string
          name: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          budget_group?: string | null
          color?: string
          created_at?: string
          icon?: string | null
          id?: string
          kind?: string
          name: string
          user_id: string
        }
        Update: {
          budget_group?: string | null
          color?: string
          created_at?: string
          icon?: string | null
          id?: string
          kind?: string
          name?: string
          user_id?: string
        }
        Relationships: []
      }
      debt_installments: {
        Row: {
          amount: number
          created_at: string
          debt_id: string
          due_date: string
          id: string
          number: number
          paid: boolean
          transaction_id: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount?: number
          created_at?: string
          debt_id: string
          due_date: string
          id?: string
          number: number
          paid?: boolean
          transaction_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          debt_id?: string
          due_date?: string
          id?: string
          number?: number
          paid?: boolean
          transaction_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "debt_installments_debt_id_fkey"
            columns: ["debt_id"]
            isOneToOne: false
            referencedRelation: "debts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "debt_installments_transaction_id_fkey"
            columns: ["transaction_id"]
            isOneToOne: false
            referencedRelation: "transactions"
            referencedColumns: ["id"]
          },
        ]
      }
      debts: {
        Row: {
          archived: boolean
          bank_id: string | null
          category_id: string | null
          color: string
          created_at: string
          icon: string
          id: string
          installments_total: number
          name: string
          note: string | null
          sort_order: number
          total_amount: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          archived?: boolean
          bank_id?: string | null
          category_id?: string | null
          color?: string
          created_at?: string
          icon?: string
          id?: string
          installments_total?: number
          name: string
          note?: string | null
          sort_order?: number
          total_amount?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          archived?: boolean
          bank_id?: string | null
          category_id?: string | null
          color?: string
          created_at?: string
          icon?: string
          id?: string
          installments_total?: number
          name?: string
          note?: string | null
          sort_order?: number
          total_amount?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "debts_bank_id_fkey"
            columns: ["bank_id"]
            isOneToOne: false
            referencedRelation: "banks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "debts_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      friendships: {
        Row: {
          created_at: string
          friend_id: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          friend_id: string
          id?: string
          user_id: string
        }
        Update: {
          created_at?: string
          friend_id?: string
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      mission_history: {
        Row: {
          day: string
          id: string
          mission_id: string
          occurred_at: string
          points: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          day?: string
          id?: string
          mission_id: string
          occurred_at?: string
          points?: number
          user_id: string
        }
        Update: {
          day?: string
          id?: string
          mission_id?: string
          occurred_at?: string
          points?: number
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar: string | null
          baby_mode: boolean
          birthdate: string | null
          budget_plan: NonNullable<Json>
          cash_amount: number
          created_at: string
          email: string | null
          experience_level: string
          friend_code: string | null
          gender: string | null
          hidden_tabs: string[]
          id: string
          job: string | null
          license_expires_at: string | null
          license_kind: string
          license_started_at: string | null
          name: string
          sound_enabled: boolean
          total_points: number
          updated_at: string
          yearly_goal: number | null
        }
        ComputedFields: never
        Insert: {
          avatar?: string | null
          baby_mode?: boolean
          birthdate?: string | null
          budget_plan?: NonNullable<Json>
          cash_amount?: number
          created_at?: string
          email?: string | null
          experience_level?: string
          friend_code?: string | null
          gender?: string | null
          hidden_tabs?: string[]
          id: string
          job?: string | null
          license_expires_at?: string | null
          license_kind?: string
          license_started_at?: string | null
          name?: string
          sound_enabled?: boolean
          total_points?: number
          updated_at?: string
          yearly_goal?: number | null
        }
        Update: {
          avatar?: string | null
          baby_mode?: boolean
          birthdate?: string | null
          budget_plan?: NonNullable<Json>
          cash_amount?: number
          created_at?: string
          email?: string | null
          experience_level?: string
          friend_code?: string | null
          gender?: string | null
          hidden_tabs?: string[]
          id?: string
          job?: string | null
          license_expires_at?: string | null
          license_kind?: string
          license_started_at?: string | null
          name?: string
          sound_enabled?: boolean
          total_points?: number
          updated_at?: string
          yearly_goal?: number | null
        }
        Relationships: []
      }
      project_expenses: {
        Row: {
          amount: number
          created_at: string
          date: string
          id: string
          include_in_expenses: boolean
          name: string
          project_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount?: number
          created_at?: string
          date?: string
          id?: string
          include_in_expenses?: boolean
          name: string
          project_id: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          date?: string
          id?: string
          include_in_expenses?: boolean
          name?: string
          project_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_expenses_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      project_goals: {
        Row: {
          created_at: string
          date: string | null
          description: string
          done: boolean
          icon: string
          id: string
          link: string | null
          project_id: string
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          date?: string | null
          description?: string
          done?: boolean
          icon?: string
          id?: string
          link?: string | null
          project_id: string
          title: string
          user_id: string
        }
        Update: {
          created_at?: string
          date?: string | null
          description?: string
          done?: boolean
          icon?: string
          id?: string
          link?: string | null
          project_id?: string
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_goals_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      projects: {
        Row: {
          cover: string | null
          created_at: string
          description: string
          id: string
          name: string
          sort_order: number
          target_date: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          cover?: string | null
          created_at?: string
          description?: string
          id?: string
          name: string
          sort_order?: number
          target_date?: string | null
          user_id: string
        }
        Update: {
          cover?: string | null
          created_at?: string
          description?: string
          id?: string
          name?: string
          sort_order?: number
          target_date?: string | null
          user_id?: string
        }
        Relationships: []
      }
      receivable_installments: {
        Row: {
          amount: number
          created_at: string
          due_date: string
          id: string
          number: number
          receivable_id: string
          received: boolean
          transaction_id: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount?: number
          created_at?: string
          due_date: string
          id?: string
          number: number
          receivable_id: string
          received?: boolean
          transaction_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          due_date?: string
          id?: string
          number?: number
          receivable_id?: string
          received?: boolean
          transaction_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "receivable_installments_receivable_id_fkey"
            columns: ["receivable_id"]
            isOneToOne: false
            referencedRelation: "receivables"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "receivable_installments_transaction_id_fkey"
            columns: ["transaction_id"]
            isOneToOne: false
            referencedRelation: "transactions"
            referencedColumns: ["id"]
          },
        ]
      }
      receivables: {
        Row: {
          archived: boolean
          bank_id: string | null
          category_id: string | null
          color: string
          created_at: string
          icon: string
          id: string
          installments_total: number
          name: string
          note: string | null
          sort_order: number
          total_amount: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          archived?: boolean
          bank_id?: string | null
          category_id?: string | null
          color?: string
          created_at?: string
          icon?: string
          id?: string
          installments_total?: number
          name: string
          note?: string | null
          sort_order?: number
          total_amount?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          archived?: boolean
          bank_id?: string | null
          category_id?: string | null
          color?: string
          created_at?: string
          icon?: string
          id?: string
          installments_total?: number
          name?: string
          note?: string | null
          sort_order?: number
          total_amount?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "receivables_bank_id_fkey"
            columns: ["bank_id"]
            isOneToOne: false
            referencedRelation: "banks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "receivables_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      subscription_usage_logs: {
        Row: {
          created_at: string
          id: string
          level: string
          subscription_id: string
          user_id: string
          week_start: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          level: string
          subscription_id: string
          user_id: string
          week_start: string
        }
        Update: {
          created_at?: string
          id?: string
          level?: string
          subscription_id?: string
          user_id?: string
          week_start?: string
        }
        Relationships: [
          {
            foreignKeyName: "subscription_usage_logs_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "subscriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      subscriptions: {
        Row: {
          active: boolean
          amount: number
          color: string
          created_at: string
          essential: string
          first_charge_date: string
          icon: string
          id: string
          importance: string
          name: string
          recurrence_months: number
          updated_at: string
          usage_frequency: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          amount?: number
          color?: string
          created_at?: string
          essential?: string
          first_charge_date: string
          icon?: string
          id?: string
          importance?: string
          name: string
          recurrence_months?: number
          updated_at?: string
          usage_frequency?: string
          user_id: string
        }
        Update: {
          active?: boolean
          amount?: number
          color?: string
          created_at?: string
          essential?: string
          first_charge_date?: string
          icon?: string
          id?: string
          importance?: string
          name?: string
          recurrence_months?: number
          updated_at?: string
          usage_frequency?: string
          user_id?: string
        }
        Relationships: []
      }
      transactions: {
        Row: {
          amount: number
          applied_to_balance: boolean
          bank_id: string | null
          card_id: string | null
          category_id: string | null
          created_at: string
          date: string
          description: string
          essential: string | null
          id: string
          installment_group_id: string | null
          installment_no: number | null
          installment_total: number | null
          payment_method: string | null
          subscription_id: string | null
          tag: string | null
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          applied_to_balance?: boolean
          bank_id?: string | null
          card_id?: string | null
          category_id?: string | null
          created_at?: string
          date: string
          description?: string
          essential?: string | null
          id?: string
          installment_group_id?: string | null
          installment_no?: number | null
          installment_total?: number | null
          payment_method?: string | null
          subscription_id?: string | null
          tag?: string | null
          type: string
          user_id: string
        }
        Update: {
          amount?: number
          applied_to_balance?: boolean
          bank_id?: string | null
          card_id?: string | null
          category_id?: string | null
          created_at?: string
          date?: string
          description?: string
          essential?: string | null
          id?: string
          installment_group_id?: string | null
          installment_no?: number | null
          installment_total?: number | null
          payment_method?: string | null
          subscription_id?: string | null
          tag?: string | null
          type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "transactions_bank_id_fkey"
            columns: ["bank_id"]
            isOneToOne: false
            referencedRelation: "banks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transactions_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: false
            referencedRelation: "cards"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transactions_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transactions_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "subscriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      business_dashboard: {
        Args: { p_company_id: string; p_month: string; p_today?: string }
        Returns: Json
      }
      business_product_margins: {
        Args: { p_company_id: string; p_month: string }
        Returns: Json
      }
      confirm_partial_installment: {
        Args: {
          p_amount: number
          p_date: string
          p_expected: Json
          p_installment: string
          p_kind: string
          p_record: string
        }
        Returns: Json
      }
      create_business_purchase: {
        Args: { p_payload: Json }
        Returns: {
          company_id: string
          created_at: string
          id: string
          installments_total: number
          notes: string | null
          purchase_date: string
          supplier_id: string
          total_amount: number
        }
        SetofOptions: {
          from: "*"
          to: "business_purchases"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      create_business_sale: {
        Args: { p_payload: Json }
        Returns: {
          client_id: string
          company_id: string
          created_at: string
          id: string
          installments_total: number
          notes: string | null
          payment_method: string
          sale_date: string
          total_amount: number
        }
        SetofOptions: {
          from: "*"
          to: "business_sales"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      financial_recovery_snapshot: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      find_profile_by_friend_code: {
        Args: { _code: string }
        Returns: {
          avatar: string
          friend_code: string
          id: string
          name: string
          total_points: number
        }[]
      }
      gen_access_code: { Args: Record<PropertyKey, never>; Returns: string }
      gen_friend_code: { Args: Record<PropertyKey, never>; Returns: string }
      get_my_friends_ranking: {
        Args: Record<PropertyKey, never>
        Returns: {
          avatar: string
          friend_code: string
          id: string
          name: string
          total_points: number
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      redeem_access_key: {
        Args: { _code: string }
        Returns: {
          license_expires_at: string
          license_kind: string
        }[]
      }
      redeem_business_access_key: {
        Args: { _code: string }
        Returns: {
          access_key_id: string | null
          created_at: string
          id: string
          logo_path: string | null
          name: string
          updated_at: string
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "business_companies"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      restore_business_backup: {
        Args: { p_payload: Json; p_replace?: boolean }
        Returns: Json
      }
      restore_financial_action: {
        Args: { p_changes: Json }
        Returns: undefined
      }
      update_business_purchase_installment: {
        Args: { p_amount: number; p_due_date: string; p_installment_id: string }
        Returns: {
          company_id: string
          created_at: string
          id: string
          installments_total: number
          notes: string | null
          purchase_date: string
          supplier_id: string
          total_amount: number
        }
        SetofOptions: {
          from: "*"
          to: "business_purchases"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      update_business_sale: {
        Args: { p_payload: Json }
        Returns: {
          client_id: string
          company_id: string
          created_at: string
          id: string
          installments_total: number
          notes: string | null
          payment_method: string
          sale_date: string
          total_amount: number
        }
        SetofOptions: {
          from: "*"
          to: "business_sales"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      user_business_company_ids: {
        Args: Record<PropertyKey, never>
        Returns: string[]
      }
    }
    Enums: {
      app_role: "admin" | "user"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "user"],
    },
  },
} as const
