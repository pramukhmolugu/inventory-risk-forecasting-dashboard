import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export interface Product {
  id: string;
  sku: string;
  name: string;
  category: string;
  cost_price: number;
  selling_price: number;
  current_stock: number;
  reorder_point: number;
  reorder_quantity: number;
  lead_time_days: number;
  supplier_id: string;
  created_at: string;
  updated_at: string;
}

export interface SalesHistory {
  id: string;
  product_id: string;
  quantity_sold: number;
  sale_date: string;
  revenue: number;
  created_at: string;
}

export interface Supplier {
  id: string;
  name: string;
  contact_email: string;
  reliability_score: number;
  created_at: string;
}
