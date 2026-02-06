import { supabase, Product, SalesHistory } from './supabase';

export interface ProductAnalytics {
  product: Product;
  averageDailyDemand: number;
  demandVariability: number;
  daysUntilStockout: number;
  stockoutRisk: 'critical' | 'high' | 'medium' | 'low';
  recommendedAction: string;
  reorderAmount: number;
  totalSales30Days: number;
  totalRevenue30Days: number;
  turnoverRate: number;
}

export async function fetchProductsWithSales(): Promise<ProductAnalytics[]> {
  const { data: products, error: productsError } = await supabase
    .from('products')
    .select('*')
    .order('name');

  if (productsError) throw productsError;

  const { data: salesHistory, error: salesError } = await supabase
    .from('sales_history')
    .select('*')
    .gte('sale_date', new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString());

  if (salesError) throw salesError;

  const analytics: ProductAnalytics[] = products.map(product => {
    const productSales = salesHistory.filter(s => s.product_id === product.id);

    const sales30Days = productSales.filter(s => {
      const saleDate = new Date(s.sale_date);
      const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
      return saleDate >= thirtyDaysAgo;
    });

    const totalSales30Days = sales30Days.reduce((sum, s) => sum + s.quantity_sold, 0);
    const totalRevenue30Days = sales30Days.reduce((sum, s) => sum + s.revenue, 0);

    const averageDailyDemand = totalSales30Days / 30;

    const dailySales = sales30Days.reduce((acc, s) => {
      const date = s.sale_date;
      acc[date] = (acc[date] || 0) + s.quantity_sold;
      return acc;
    }, {} as Record<string, number>);

    const dailyValues = Object.values(dailySales);
    const variance = dailyValues.length > 1
      ? dailyValues.reduce((sum, v) => sum + Math.pow(v - averageDailyDemand, 2), 0) / dailyValues.length
      : 0;
    const demandVariability = Math.sqrt(variance);

    const safetyStock = demandVariability * Math.sqrt(product.lead_time_days) * 1.65;
    const optimalReorderPoint = (averageDailyDemand * product.lead_time_days) + safetyStock;

    const daysUntilStockout = averageDailyDemand > 0
      ? Math.floor(product.current_stock / averageDailyDemand)
      : 999;

    let stockoutRisk: 'critical' | 'high' | 'medium' | 'low';
    let recommendedAction: string;
    let reorderAmount = 0;

    if (product.current_stock <= 0) {
      stockoutRisk = 'critical';
      recommendedAction = `URGENT: Out of stock! Order ${product.reorder_quantity} units immediately`;
      reorderAmount = product.reorder_quantity;
    } else if (product.current_stock < product.reorder_point * 0.5) {
      stockoutRisk = 'critical';
      recommendedAction = `CRITICAL: Order ${product.reorder_quantity} units now (${daysUntilStockout} days until stockout)`;
      reorderAmount = product.reorder_quantity;
    } else if (product.current_stock < product.reorder_point) {
      stockoutRisk = 'high';
      recommendedAction = `HIGH PRIORITY: Order ${product.reorder_quantity} units soon (${daysUntilStockout} days remaining)`;
      reorderAmount = product.reorder_quantity;
    } else if (product.current_stock < optimalReorderPoint) {
      stockoutRisk = 'medium';
      recommendedAction = `Monitor closely. Consider ordering ${Math.ceil(optimalReorderPoint - product.current_stock)} units`;
      reorderAmount = Math.ceil(optimalReorderPoint - product.current_stock);
    } else {
      stockoutRisk = 'low';
      recommendedAction = 'Stock levels adequate. No action needed';
      reorderAmount = 0;
    }

    const turnoverRate = product.cost_price > 0 && product.current_stock > 0
      ? (totalSales30Days * product.cost_price) / (product.current_stock * product.cost_price) * 12
      : 0;

    return {
      product,
      averageDailyDemand,
      demandVariability,
      daysUntilStockout,
      stockoutRisk,
      recommendedAction,
      reorderAmount,
      totalSales30Days,
      totalRevenue30Days,
      turnoverRate
    };
  });

  return analytics.sort((a, b) => {
    const riskOrder = { critical: 0, high: 1, medium: 2, low: 3 };
    return riskOrder[a.stockoutRisk] - riskOrder[b.stockoutRisk];
  });
}

export function calculateInventoryMetrics(analytics: ProductAnalytics[]) {
  const totalProducts = analytics.length;
  const criticalItems = analytics.filter(a => a.stockoutRisk === 'critical').length;
  const highRiskItems = analytics.filter(a => a.stockoutRisk === 'high').length;
  const totalInventoryValue = analytics.reduce((sum, a) =>
    sum + (a.product.current_stock * a.product.cost_price), 0
  );
  const totalRevenue30Days = analytics.reduce((sum, a) => sum + a.totalRevenue30Days, 0);
  const itemsNeedingReorder = analytics.filter(a => a.reorderAmount > 0).length;
  const averageTurnoverRate = analytics.reduce((sum, a) => sum + a.turnoverRate, 0) / totalProducts;

  return {
    totalProducts,
    criticalItems,
    highRiskItems,
    totalInventoryValue,
    totalRevenue30Days,
    itemsNeedingReorder,
    averageTurnoverRate
  };
}
