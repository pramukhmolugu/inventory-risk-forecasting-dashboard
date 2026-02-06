/*
  # E-Commerce Inventory Optimization System

  1. New Tables
    - `products`
      - `id` (uuid, primary key)
      - `sku` (text, unique product identifier)
      - `name` (text, product name)
      - `category` (text, product category)
      - `cost_price` (decimal, unit cost)
      - `selling_price` (decimal, unit selling price)
      - `current_stock` (integer, current inventory level)
      - `reorder_point` (integer, when to reorder)
      - `reorder_quantity` (integer, how much to order)
      - `lead_time_days` (integer, supplier lead time)
      - `supplier_id` (uuid, foreign key)
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

    - `suppliers`
      - `id` (uuid, primary key)
      - `name` (text, supplier name)
      - `contact_email` (text, contact info)
      - `reliability_score` (decimal, 0-100)
      - `created_at` (timestamptz)

    - `sales_history`
      - `id` (uuid, primary key)
      - `product_id` (uuid, foreign key)
      - `quantity_sold` (integer)
      - `sale_date` (date)
      - `revenue` (decimal)
      - `created_at` (timestamptz)

    - `inventory_transactions`
      - `id` (uuid, primary key)
      - `product_id` (uuid, foreign key)
      - `transaction_type` (text, 'purchase', 'sale', 'adjustment')
      - `quantity_change` (integer)
      - `transaction_date` (timestamptz)
      - `notes` (text)

  2. Security
    - Enable RLS on all tables
    - Add policies for public read access (demo purposes)
*/

-- Create suppliers table
CREATE TABLE IF NOT EXISTS suppliers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  contact_email text,
  reliability_score decimal(5,2) DEFAULT 85.0,
  created_at timestamptz DEFAULT now()
);

-- Create products table
CREATE TABLE IF NOT EXISTS products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sku text UNIQUE NOT NULL,
  name text NOT NULL,
  category text NOT NULL,
  cost_price decimal(10,2) NOT NULL,
  selling_price decimal(10,2) NOT NULL,
  current_stock integer DEFAULT 0,
  reorder_point integer DEFAULT 20,
  reorder_quantity integer DEFAULT 100,
  lead_time_days integer DEFAULT 7,
  supplier_id uuid REFERENCES suppliers(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create sales_history table
CREATE TABLE IF NOT EXISTS sales_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid REFERENCES products(id) ON DELETE CASCADE,
  quantity_sold integer NOT NULL,
  sale_date date NOT NULL,
  revenue decimal(10,2) NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- Create inventory_transactions table
CREATE TABLE IF NOT EXISTS inventory_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid REFERENCES products(id) ON DELETE CASCADE,
  transaction_type text NOT NULL CHECK (transaction_type IN ('purchase', 'sale', 'adjustment')),
  quantity_change integer NOT NULL,
  transaction_date timestamptz DEFAULT now(),
  notes text
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_sales_history_product_date ON sales_history(product_id, sale_date DESC);
CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);
CREATE INDEX IF NOT EXISTS idx_inventory_transactions_product ON inventory_transactions(product_id, transaction_date DESC);

-- Enable Row Level Security
ALTER TABLE suppliers ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE sales_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory_transactions ENABLE ROW LEVEL SECURITY;

-- Create policies for public read access (demo purposes)
CREATE POLICY "Public read access for suppliers"
  ON suppliers FOR SELECT
  TO anon
  USING (true);

CREATE POLICY "Public read access for products"
  ON products FOR SELECT
  TO anon
  USING (true);

CREATE POLICY "Public read access for sales_history"
  ON sales_history FOR SELECT
  TO anon
  USING (true);

CREATE POLICY "Public read access for inventory_transactions"
  ON inventory_transactions FOR SELECT
  TO anon
  USING (true);