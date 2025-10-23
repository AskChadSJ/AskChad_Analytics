import { useEffect, useState } from 'react';
import { analyticsAPI } from '../lib/api';
import { useAuth } from '../context/AuthContext';

export default function Dashboard() {
  const { user } = useAuth();
  const [metrics, setMetrics] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    loadDashboard();
  }, []);

  const loadDashboard = async () => {
    try {
      const response = await analyticsAPI.getDashboard({ range: 'last_7_days' });
      setMetrics(response.data.metrics);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-gray-600">Loading dashboard...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 py-4 sm:px-6 lg:px-8 flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
            <p className="text-sm text-gray-600">Welcome back, {user?.name}</p>
          </div>
          <nav className="flex gap-4">
            <a href="/dashboard" className="text-blue-600 font-medium">Dashboard</a>
            <a href="/settings" className="text-gray-600 hover:text-gray-900">Settings</a>
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 py-6 sm:px-6 lg:px-8">
        {error && (
          <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded text-red-700">
            {error}
          </div>
        )}

        {/* Metrics Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {/* Leads Created */}
          <MetricCard
            title="Leads Created"
            value={metrics?.leadsCreated?.count || 0}
            color="blue"
          />

          {/* Response Rate */}
          <MetricCard
            title="Response Rate"
            value={`${(metrics?.responseRate?.responseRate || 0).toFixed(1)}%`}
            subtitle={`${metrics?.responseRate?.responded || 0} / ${metrics?.responseRate?.totalLeads || 0}`}
            color="green"
          />

          {/* Conversion Rate */}
          <MetricCard
            title="Conversion Rate"
            value={`${(metrics?.conversionRate?.conversionRate || 0).toFixed(1)}%`}
            subtitle={`${metrics?.conversionRate?.won || 0} won / ${metrics?.conversionRate?.total || 0} total`}
            color="purple"
          />

          {/* Show Rate */}
          <MetricCard
            title="Show Rate"
            value={`${(metrics?.appointmentStats?.showRate || 0).toFixed(1)}%`}
            subtitle={`${metrics?.appointmentStats?.showed || 0} / ${metrics?.appointmentStats?.total || 0}`}
            color="orange"
          />
        </div>

        {/* Timeline Chart Placeholder */}
        <div className="bg-white rounded-lg shadow p-6 mb-6">
          <h2 className="text-lg font-semibold mb-4">Leads Timeline</h2>
          <div className="text-gray-500 text-center py-8">
            {metrics?.timeline?.total || 0} leads in the last 7 days
          </div>
        </div>

        {/* UTM Analysis */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold mb-4">Top Sources</h2>
            <div className="space-y-2">
              {metrics?.utmAnalysis?.bySource?.slice(0, 5).map((item: any) => (
                <div key={item.name} className="flex justify-between items-center py-2 border-b">
                  <span className="text-gray-700">{item.name || 'Direct'}</span>
                  <span className="font-semibold">{item.count}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold mb-4">Top Campaigns</h2>
            <div className="space-y-2">
              {metrics?.utmAnalysis?.byCampaign?.slice(0, 5).map((item: any) => (
                <div key={item.name} className="flex justify-between items-center py-2 border-b">
                  <span className="text-gray-700">{item.name || 'None'}</span>
                  <span className="font-semibold">{item.count}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

function MetricCard({ title, value, subtitle, color }: any) {
  const colors: any = {
    blue: 'bg-blue-50 text-blue-700',
    green: 'bg-green-50 text-green-700',
    purple: 'bg-purple-50 text-purple-700',
    orange: 'bg-orange-50 text-orange-700',
  };

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <h3 className="text-sm font-medium text-gray-600 mb-2">{title}</h3>
      <div className={`text-3xl font-bold ${colors[color] || colors.blue}`}>
        {value}
      </div>
      {subtitle && <p className="text-sm text-gray-500 mt-1">{subtitle}</p>}
    </div>
  );
}
