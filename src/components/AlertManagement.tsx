import { useState, useEffect } from 'react';
import { Bell, AlertCircle, AlertTriangle, Info, X, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { apiClient } from '../lib/api-client';

interface Alert {
  id: string;
  title: string;
  description: string;
  user_id: string;
  pond_id: string | null;
  pond_name?: string;
  priority: 'low' | 'medium' | 'high' | 'critical';
  status: 'new' | 'read' | 'dismissed';
  recommendation_id: string | null;
  created_at: string;
}

interface AlertManagementProps {
  onAlertUpdate?: () => void;
}

export const AlertManagement = ({ onAlertUpdate }: AlertManagementProps) => {
  const { user } = useAuth();
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'new' | 'read'>('all');

  useEffect(() => {
    if (user) {
      fetchAlerts();
    }
  }, [user, filter]);

  const fetchAlerts = async () => {
    try {
      setLoading(true);
      const data = await apiClient.alerts.list();
      const alertsList = Array.isArray(data) ? data : [];

      const filtered = alertsList.filter((alert: any) => {
        if (filter === 'new') return alert.status === 'new';
        if (filter === 'read') return alert.status === 'read';
        return alert.status !== 'dismissed';
      });

      const formattedAlerts = filtered
        .sort((a: any, b: any) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
        .map((alert: any) => ({
          id: alert.id,
          title: alert.title,
          description: alert.description || alert.message,
          user_id: alert.user_id,
          pond_id: alert.pond_id,
          pond_name: alert.pond_name || alert.ponds?.name,
          priority: alert.priority,
          status: alert.status,
          recommendation_id: alert.recommendation_id,
          created_at: alert.created_at,
        }));

      setAlerts(formattedAlerts);
    } catch (error) {
      console.error('Error fetching alerts:', error);
    } finally {
      setLoading(false);
    }
  };

  const markAsRead = async (alertId: string) => {
    try {
      await apiClient.alerts.updateStatus(alertId, 'read');
      fetchAlerts();
      onAlertUpdate?.();
    } catch (error) {
      console.error('Error marking alert as read:', error);
    }
  };

  const dismissAlert = async (alertId: string) => {
    try {
      await apiClient.alerts.updateStatus(alertId, 'dismissed');
      fetchAlerts();
      onAlertUpdate?.();
    } catch (error) {
      console.error('Error dismissing alert:', error);
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'critical':
        return 'bg-red-100 text-red-800 border-red-200';
      case 'high':
        return 'bg-orange-100 text-orange-800 border-orange-200';
      case 'medium':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'low':
        return 'bg-primary-100 text-primary-800 border-primary-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getPriorityIcon = (priority: string) => {
    switch (priority) {
      case 'critical':
      case 'high':
        return <AlertCircle className="w-5 h-5" />;
      case 'medium':
        return <AlertTriangle className="w-5 h-5" />;
      default:
        return <Info className="w-5 h-5" />;
    }
  };

  const newAlertsCount = alerts.filter(a => a.status === 'new').length;

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500 dark:text-gray-400">Loading alerts...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Alerts</h1>
          <p className="text-gray-600 dark:text-gray-300 mt-1">
            {newAlertsCount > 0
              ? `You have ${newAlertsCount} new ${newAlertsCount === 1 ? 'alert' : 'alerts'}`
              : 'All caught up!'
            }
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <button
            onClick={() => setFilter('all')}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              filter === 'all'
                ? 'bg-primary-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            All
          </button>
          <button
            onClick={() => setFilter('new')}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              filter === 'new'
                ? 'bg-primary-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            New {newAlertsCount > 0 && <span className="ml-1">({newAlertsCount})</span>}
          </button>
          <button
            onClick={() => setFilter('read')}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              filter === 'read'
                ? 'bg-primary-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            Read
          </button>
        </div>
      </div>

      {alerts.length === 0 ? (
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-12 text-center">
          <Bell className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">No alerts</h3>
          <p className="text-gray-600 dark:text-gray-300">
            {filter === 'new'
              ? "You don't have any new alerts"
              : filter === 'read'
              ? "You don't have any read alerts"
              : "You don't have any alerts"
            }
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {alerts.map((alert) => (
            <div
              key={alert.id}
              className={`bg-white rounded-xl shadow-sm border-2 transition-all ${
                alert.status === 'new'
                  ? 'border-primary-300 shadow-md'
                  : 'border-gray-200'
              }`}
            >
              <div className="p-6">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-2">
                      <span
                        className={`inline-flex items-center space-x-1 px-3 py-1 rounded-lg text-sm font-medium border ${getPriorityColor(
                          alert.priority
                        )}`}
                      >
                        {getPriorityIcon(alert.priority)}
                        <span className="capitalize">{alert.priority}</span>
                      </span>
                      {alert.status === 'new' && (
                        <span className="px-3 py-1 bg-primary-600 text-white text-sm font-medium rounded-lg">
                          New
                        </span>
                      )}
                      {alert.pond_name && (
                        <span className="text-sm text-gray-600 dark:text-gray-300">
                          Pond: <span className="font-medium">{alert.pond_name}</span>
                        </span>
                      )}
                    </div>
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                      {alert.title}
                    </h3>
                    <p className="text-gray-700 dark:text-gray-300 mb-3">{alert.description}</p>
                    <div className="flex items-center space-x-4 text-sm text-gray-500 dark:text-gray-400">
                      <span>{new Date(alert.created_at).toLocaleString()}</span>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2 ml-4">
                    {alert.status === 'new' && (
                      <button
                        onClick={() => markAsRead(alert.id)}
                        className="p-2 text-primary-600 hover:bg-primary-50 rounded-lg transition-colors"
                        title="Mark as read"
                      >
                        <Eye className="w-5 h-5" />
                      </button>
                    )}
                    <button
                      onClick={() => dismissAlert(alert.id)}
                      className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      title="Dismiss alert"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
