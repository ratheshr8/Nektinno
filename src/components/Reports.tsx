import { useState, useEffect } from 'react';
import { BarChart3, TrendingUp, Users, Waves } from 'lucide-react';
import { apiClient } from '../lib/api-client';

interface Stats {
  totalPonds: number;
  activePonds: number;
  totalEmployees: number;
  activeEmployees: number;
}

export const Reports = () => {
  const [stats, setStats] = useState<Stats>({
    totalPonds: 0,
    activePonds: 0,
    totalEmployees: 0,
    activeEmployees: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      const [pondsData, employeesData] = await Promise.all([
        apiClient.ponds.list().catch(() => []),
        apiClient.employees.list().catch(() => []),
      ]);

      const ponds = Array.isArray(pondsData) ? pondsData : [];
      const employees = Array.isArray(employeesData) ? employeesData : [];

      setStats({
        totalPonds: ponds.length,
        activePonds: ponds.filter((p: any) => p.status === 'active').length,
        totalEmployees: employees.length,
        activeEmployees: employees.filter((e: any) => e.status === 'active').length,
      });
    } catch (error) {
      console.error('Error loading stats:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="text-center py-12">Loading reports...</div>;
  }

  const statCards = [
    {
      title: 'Total Ponds',
      value: stats.totalPonds,
      icon: Waves,
      color: 'bg-primary-500',
      bgColor: 'bg-primary-100',
    },
    {
      title: 'Active Ponds',
      value: stats.activePonds,
      icon: TrendingUp,
      color: 'bg-green-500',
      bgColor: 'bg-green-100',
    },
    {
      title: 'Total Employees',
      value: stats.totalEmployees,
      icon: Users,
      color: 'bg-purple-500',
      bgColor: 'bg-purple-100',
    },
    {
      title: 'Active Employees',
      value: stats.activeEmployees,
      icon: BarChart3,
      color: 'bg-orange-500',
      bgColor: 'bg-orange-100',
    },
  ];

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-bold bg-gradient-to-r from-slate-800 to-slate-600 bg-clip-text text-transparent">Reports & Analytics</h2>
        <p className="text-slate-600 mt-1 font-medium">Overview of your farm operations</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.title}
              className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6 hover:shadow-md transition-all"
            >
              <div className="flex items-center justify-between mb-4">
                <div className={`${card.bgColor} p-3 rounded-lg`}>
                  <Icon className={`w-6 h-6 ${card.color.replace('bg-', 'text-')}`} />

                </div>
              </div>
              <div>
                <p className="text-gray-600 dark:text-gray-300 text-sm mb-1">{card.title}</p>
                <p className="text-3xl font-bold text-gray-900 dark:text-white">{card.value}</p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">System Overview</h3>
        <div className="space-y-4">
          <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
            <div>
              <p className="font-medium text-gray-900 dark:text-white">Pond Utilization</p>
              <p className="text-sm text-gray-600 dark:text-gray-300">Active vs Total Ponds</p>
            </div>
            <div className="text-right">
              <p className="text-2xl font-bold text-primary-600">
                {stats.totalPonds > 0
                  ? Math.round((stats.activePonds / stats.totalPonds) * 100)
                  : 0}
                %
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
            <div>
              <p className="font-medium text-gray-900 dark:text-white">Employee Utilization</p>
              <p className="text-sm text-gray-600 dark:text-gray-300">Active vs Total Employees</p>
            </div>
            <div className="text-right">
              <p className="text-2xl font-bold text-green-600">
                {stats.totalEmployees > 0
                  ? Math.round((stats.activeEmployees / stats.totalEmployees) * 100)
                  : 0}
                %
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
