import { useState, useEffect } from 'react';
import {
  Package,
  TrendingUp,
  AlertTriangle,
  DollarSign,
  BarChart3,
  ShoppingCart,
  Activity
} from 'lucide-react';
import MetricsCard from './MetricsCard';
import ProductTable from './ProductTable';
import FilterBar from './FilterBar';
import { fetchProductsWithSales, calculateInventoryMetrics, ProductAnalytics } from '../lib/analytics';

export default function Dashboard() {
  const [products, setProducts] = useState<ProductAnalytics[]>([]);
  const [filteredProducts, setFilteredProducts] = useState<ProductAnalytics[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedRisk, setSelectedRisk] = useState('');

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    filterProducts();
  }, [products, searchTerm, selectedCategory, selectedRisk]);

  const loadData = async () => {
    try {
      setLoading(true);
      const data = await fetchProductsWithSales();
      setProducts(data);
      setFilteredProducts(data);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const filterProducts = () => {
    let filtered = [...products];

    if (searchTerm) {
      const search = searchTerm.toLowerCase();
      filtered = filtered.filter(p =>
        p.product.name.toLowerCase().includes(search) ||
        p.product.sku.toLowerCase().includes(search)
      );
    }

    if (selectedCategory) {
      filtered = filtered.filter(p => p.product.category === selectedCategory);
    }

    if (selectedRisk) {
      filtered = filtered.filter(p => p.stockoutRisk === selectedRisk);
    }

    setFilteredProducts(filtered);
  };

  const exportToCSV = () => {
    const headers = [
      'SKU',
      'Product Name',
      'Category',
      'Current Stock',
      'Reorder Point',
      'Avg Daily Demand',
      'Days Until Stockout',
      'Risk Level',
      'Reorder Amount',
      'Recommended Action'
    ];

    const rows = filteredProducts.map(item => [
      item.product.sku,
      item.product.name,
      item.product.category,
      item.product.current_stock,
      item.product.reorder_point,
      item.averageDailyDemand.toFixed(2),
      item.daysUntilStockout,
      item.stockoutRisk,
      item.reorderAmount,
      item.recommendedAction
    ]);

    const csv = [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `inventory-analysis-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
          <p className="mt-4 text-gray-600 font-medium">Loading inventory data...</p>
        </div>
      </div>
    );
  }

  const metrics = calculateInventoryMetrics(products);
  const categories = [...new Set(products.map(p => p.product.category))];

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-600 rounded-lg">
              <BarChart3 className="w-8 h-8 text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-gray-900">
                Inventory Optimization Dashboard
              </h1>
              <p className="text-sm text-gray-600 mt-1">
                Real-time inventory analysis with demand forecasting and stockout prevention
              </p>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <MetricsCard
            title="Total Products"
            value={metrics.totalProducts}
            subtitle={`${metrics.itemsNeedingReorder} need reorder`}
            icon={Package}
            color="blue"
          />
          <MetricsCard
            title="Critical Items"
            value={metrics.criticalItems}
            subtitle="Require immediate action"
            icon={AlertTriangle}
            color="red"
            trend="down"
          />
          <MetricsCard
            title="Inventory Value"
            value={`$${(metrics.totalInventoryValue / 1000).toFixed(1)}K`}
            subtitle="Current stock value"
            icon={DollarSign}
            color="green"
          />
          <MetricsCard
            title="30-Day Revenue"
            value={`$${(metrics.totalRevenue30Days / 1000).toFixed(1)}K`}
            subtitle={`${metrics.averageTurnoverRate.toFixed(1)}x avg turnover`}
            icon={TrendingUp}
            color="green"
            trend="up"
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 bg-red-50 rounded-lg">
                <AlertTriangle className="w-5 h-5 text-red-600" />
              </div>
              <h3 className="font-semibold text-gray-900">High Risk Items</h3>
            </div>
            <p className="text-3xl font-bold text-red-600 mb-2">{metrics.highRiskItems}</p>
            <p className="text-sm text-gray-600">Products need attention</p>
          </div>

          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 bg-blue-50 rounded-lg">
                <ShoppingCart className="w-5 h-5 text-blue-600" />
              </div>
              <h3 className="font-semibold text-gray-900">Reorder Required</h3>
            </div>
            <p className="text-3xl font-bold text-blue-600 mb-2">{metrics.itemsNeedingReorder}</p>
            <p className="text-sm text-gray-600">Items below reorder point</p>
          </div>

          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 bg-green-50 rounded-lg">
                <Activity className="w-5 h-5 text-green-600" />
              </div>
              <h3 className="font-semibold text-gray-900">Turnover Rate</h3>
            </div>
            <p className="text-3xl font-bold text-green-600 mb-2">
              {metrics.averageTurnoverRate.toFixed(1)}x
            </p>
            <p className="text-sm text-gray-600">Annual inventory turns</p>
          </div>
        </div>

        <div className="space-y-6">
          <FilterBar
            searchTerm={searchTerm}
            onSearchChange={setSearchTerm}
            selectedCategory={selectedCategory}
            onCategoryChange={setSelectedCategory}
            selectedRisk={selectedRisk}
            onRiskChange={setSelectedRisk}
            categories={categories}
            onExport={exportToCSV}
          />

          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-gray-900">
                Product Analysis
                <span className="ml-2 text-sm font-normal text-gray-600">
                  ({filteredProducts.length} items)
                </span>
              </h2>
            </div>
            <ProductTable products={filteredProducts} />
          </div>
        </div>
      </main>
    </div>
  );
}
