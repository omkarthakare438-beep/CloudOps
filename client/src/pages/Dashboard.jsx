import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { resourceAPI, monitoringAPI, alertAPI, incidentAPI, healthAPI } from '../services/api';
import { Monitor, ShieldAlert, Activity, Users, AlertCircle, Clock } from 'lucide-react';

const StatCard = ({ title, value, icon: Icon, color, subtitle }) => (
  <div className="bg-white overflow-hidden shadow rounded-lg border border-gray-100">
    <div className="p-5">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-600">{title}</p>
          <p className="text-2xl font-bold text-gray-800">{value}</p>
          <p className="text-xs text-gray-500 mt-1">{subtitle}</p>
        </div>
        <div className={`w-10 h-10 rounded-lg ${color} flex items-center justify-center`}>
          <Icon className="w-5 h-5 text-white" />
        </div>
      </div>
    </div>
  </div>
);

export default function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState({
    resources: 0,
    alerts: 0,
    incidents: 0,
    online: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const load = async () => {
      try {
        await healthAPI.check();
        const [rRes, aRes, iRes] = await Promise.all([
          resourceAPI.list(),
          alertAPI.listAlerts(),
          incidentAPI.list(),
        ]);
        const resources = rRes.resources || [];
        const alerts = aRes.alerts || [];
        const incidents = iRes.incidents || [];
        setStats({
          resources: resources.length,
          online: resources.filter((r) => r.status === 'online').length,
          alerts: alerts.filter((a) => a.status === 'active').length,
          incidents: incidents.filter(
            (i) => i.status !== 'Closed'
          ).length,
        });
      } catch (err) {
        setError(err.message || 'Failed to load dashboard');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="flex flex-col items-center gap-4">
          <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-gray-600">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="flex justify-between items-start mb-8">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">Dashboard</h1>
            <p className="text-gray-600">Welcome back, {user?.name}</p>
          </div>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md text-sm mb-6">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <StatCard
            title="Resources"
            value={stats.resources}
            icon={Monitor}
            color="bg-blue-100 text-blue-600"
            subtitle={`${stats.online} online`}
          />
          <StatCard
            title="Active Alerts"
            value={stats.alerts}
            icon={AlertCircle}
            color="bg-red-100 text-red-600"
            subtitle="Requiring attention"
          />
          <StatCard
            title="Open Incidents"
            value={stats.incidents}
            icon={Activity}
            color="bg-orange-100 text-orange-600"
            subtitle="In progress or open"
          />
          <StatCard
            title="User Role"
            value={user?.role}
            icon={ShieldAlert}
            color="bg-purple-100 text-purple-600"
            subtitle="Account permissions"
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="bg-white shadow rounded-lg border border-gray-100 p-6">
            <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
              <Monitor className="w-5 h-5" /> Resources
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-gray-500">
                    <th className="pb-3 font-medium">Name</th>
                    <th className="pb-3 font-medium">Hostname</th>
                    <th className="pb-3 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.resources === 0 ? (
                    <tr>
                      <td colSpan="3" className="p-4 text-center text-gray-500">
                        No resources registered
                      </td>
                    </tr>
                  ) : (
                    resources.map((r) => (
                      <tr key={r._id} className="border-b text-left">
                        <td className="pb-3 font-medium">{r.name}</td>
                        <td className="pb-3 font-medium">{r.hostname}</td>
                        <td className="pb-3 font-medium">
                          <span
                            className={`inline-block px-2 py-1 text-xs rounded ${r.status === 'online' ? 'bg-green-100 text-green-600' : r.status === 'offline' ? 'bg-red-100 text-red-600' : 'bg-gray-100 text-gray-600'}`}
                          >
                            {r.status}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-white shadow rounded-lg border border-gray-100 p-6">
            <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
              <Activity className="w-5 h-5" /> Recent Activity
            </h3>
            <div className="space-y-4" id="activity-list">
              {stats.resources === 0 ? (
                <div className="p-4 text-center text-gray-500">
                  No resources registered
                </div>
              ) : (
                // Show recent metrics activity
                Array(5)
                  .fill(null)
                  .map((_, i) => (
                    <div
                      key={i}
                      className="flex items-center gap-3 px-2 py-2 border-b"
                    >
                      <div className={`w-3 h-3 rounded-full ${i % 3 === 0 ? 'bg-blue-500' : i % 3 === 1 ? 'bg-green-500' : 'bg-orange-500'}`}></div>
                      <span className="text-sm text-gray-600">Metric update</span>
                    </div>
                  ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
