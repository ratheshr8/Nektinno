import React, { useState, useEffect } from 'react';
import { apiClient } from '../../lib/api-client';
import { Download, Filter, Search, Calendar, User, Database, Activity, X, ChevronRight, Trash2 } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

interface AuditLogEntry {
  id: string;
  user_id: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  details: {
    old?: any;
    new?: any;
    timestamp: string;
  };
  created_at: string;
}

interface UserProfile {
  id: string;
  full_name: string;
  email: string;
}

export default function AuditLog() {
  const { user } = useAuth();
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [filteredLogs, setFilteredLogs] = useState<AuditLogEntry[]>([]);
  const [users, setUsers] = useState<Record<string, UserProfile>>({});
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [actionFilter, setActionFilter] = useState('ALL');
  const [entityFilter, setEntityFilter] = useState('ALL');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [isAdmin, setIsAdmin] = useState(false);
  const [selectedLog, setSelectedLog] = useState<AuditLogEntry | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    checkAdminStatus();
  }, [user]);

  useEffect(() => {
    if (isAdmin) {
      loadAuditLogs();
      loadUsers();
    }
  }, [isAdmin]);

  useEffect(() => {
    applyFilters();
  }, [logs, searchTerm, actionFilter, entityFilter, startDate, endDate]);

  const checkAdminStatus = async () => {
    if (!user) return;

    try {
      const userData = await apiClient.users.get(user.id);
      setIsAdmin(userData?.is_admin || false);
    } catch (error) {
      console.error('Error checking admin status:', error);
      setIsAdmin(false);
    }
  };

  const loadAuditLogs = async () => {
    try {
      setLoading(true);
      const data = await apiClient.auditLog.list(1, 1000);
      setLogs(data || []);
    } catch (error) {
      console.error('Error loading audit logs:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadUsers = async () => {
    try {
      const data = await apiClient.users.list();

      const userMap: Record<string, UserProfile> = {};
      data?.forEach(user => {
        userMap[user.id] = user;
      });
      setUsers(userMap);
    } catch (error) {
      console.error('Error loading users:', error);
    }
  };

  const applyFilters = () => {
    let filtered = [...logs];

    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(log =>
        log.entity_type.toLowerCase().includes(term) ||
        log.action.toLowerCase().includes(term) ||
        (log.user_id && users[log.user_id]?.full_name.toLowerCase().includes(term)) ||
        (log.user_id && users[log.user_id]?.email.toLowerCase().includes(term)) ||
        log.entity_id?.toLowerCase().includes(term)
      );
    }

    if (actionFilter !== 'ALL') {
      filtered = filtered.filter(log => log.action === actionFilter);
    }

    if (entityFilter !== 'ALL') {
      filtered = filtered.filter(log => log.entity_type === entityFilter);
    }

    if (startDate) {
      filtered = filtered.filter(log =>
        new Date(log.created_at) >= new Date(startDate)
      );
    }

    if (endDate) {
      filtered = filtered.filter(log =>
        new Date(log.created_at) <= new Date(endDate + 'T23:59:59')
      );
    }

    setFilteredLogs(filtered);
  };

  const downloadAuditLog = () => {
    const csvContent = convertToCSV(filteredLogs);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);

    link.setAttribute('href', url);
    link.setAttribute('download', `audit_log_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const convertToCSV = (data: AuditLogEntry[]) => {
    const headers = ['Timestamp', 'User', 'Email', 'Action', 'Table', 'Record ID', 'Changes'];
    const rows = data.map(log => {
      const user = log.user_id ? users[log.user_id] : null;
      const changes = getChangesSummary(log);

      return [
        new Date(log.created_at).toLocaleString(),
        user?.full_name || 'System',
        user?.email || 'N/A',
        log.action,
        log.entity_type,
        log.entity_id || 'N/A',
        `"${changes.replace(/"/g, '""')}"`
      ];
    });

    return [
      headers.join(','),
      ...rows.map(row => row.join(','))
    ].join('\n');
  };

  const getChangesSummary = (log: AuditLogEntry): string => {
    const { details } = log;

    if (log.action === 'INSERT') {
      const newData = details.new;
      const keys = Object.keys(newData || {}).filter(k =>
        !['id', 'created_at', 'updated_at'].includes(k)
      );
      return `Created with: ${keys.slice(0, 5).join(', ')}`;
    }

    if (log.action === 'DELETE') {
      return 'Record deleted';
    }

    if (log.action === 'UPDATE') {
      const oldData = details.old || {};
      const newData = details.new || {};
      const changes: string[] = [];

      Object.keys(newData).forEach(key => {
        if (oldData[key] !== newData[key] && !['updated_at'].includes(key)) {
          changes.push(`${key}: ${oldData[key]} → ${newData[key]}`);
        }
      });

      return changes.slice(0, 3).join('; ') || 'No changes detected';
    }

    return 'N/A';
  };

  const getActionColor = (action: string) => {
    switch (action) {
      case 'INSERT':
        return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
      case 'UPDATE':
        return 'bg-primary-100 text-primary-800 dark:bg-primary-900 dark:text-primary-200';
      case 'DELETE':
        return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200';
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200';
    }
  };

  const handleDeleteFilteredEntries = async () => {
    if (filteredLogs.length === 0) return;

    try {
      setDeleting(true);
      const idsToDelete = filteredLogs.map(log => log.id);

      await Promise.all(idsToDelete.map(id => apiClient.delete(`/audit-log/${id}`)));

      setShowDeleteConfirm(false);
      await loadAuditLogs();
    } catch (error) {
      console.error('Error deleting audit logs:', error);
      alert('Failed to delete audit logs. Please try again.');
    } finally {
      setDeleting(false);
    }
  };

  const uniqueEntities = Array.from(new Set(logs.map(log => log.entity_type))).sort();

  if (!isAdmin) {
    return (
      <div className="p-8 text-center">
        <Activity className="h-16 w-16 mx-auto text-gray-400 mb-4" />
        <h2 className="text-xl font-semibold text-gray-700 dark:text-gray-300 dark:text-gray-300">Access Denied</h2>
        <p className="text-gray-600 dark:text-gray-300 dark:text-gray-400 mt-2">
          Only administrators can access audit logs.
        </p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white dark:text-white flex items-center gap-2">
            <Activity className="h-7 w-7" />
            Audit Log
          </h1>
          <p className="text-sm text-gray-600 dark:text-gray-300 dark:text-gray-400 mt-1">
            Complete system activity history
          </p>
        </div>
        <div className="flex items-center gap-3">
          {filteredLogs.length > 0 && filteredLogs.length < logs.length && (
            <button
              onClick={() => setShowDeleteConfirm(true)}
              className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
            >
              <Trash2 className="h-4 w-4" />
              Clear Filtered ({filteredLogs.length})
            </button>
          )}
          <button
            onClick={downloadAuditLog}
            className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
          >
            <Download className="h-4 w-4" />
            Download CSV
          </button>
        </div>
      </div>

      <div className="bg-white dark:bg-gray-800 dark:bg-gray-800 rounded-lg shadow-md p-4 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 dark:bg-gray-700 text-gray-900 dark:text-white dark:text-white focus:ring-2 focus:ring-primary-500"
            />
          </div>

          <div className="relative">
            <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <select
              value={actionFilter}
              onChange={(e) => setActionFilter(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 dark:bg-gray-700 text-gray-900 dark:text-white dark:text-white focus:ring-2 focus:ring-primary-500"
            >
              <option value="ALL">All Actions</option>
              <option value="INSERT">Insert</option>
              <option value="UPDATE">Update</option>
              <option value="DELETE">Delete</option>
            </select>
          </div>

          <div className="relative">
            <Database className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <select
              value={entityFilter}
              onChange={(e) => setEntityFilter(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 dark:bg-gray-700 text-gray-900 dark:text-white dark:text-white focus:ring-2 focus:ring-primary-500"
            >
              <option value="ALL">All Tables</option>
              {uniqueEntities.map(entity => (
                <option key={entity} value={entity}>{entity}</option>
              ))}
            </select>
          </div>

          <div className="relative">
            <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 dark:bg-gray-700 text-gray-900 dark:text-white dark:text-white focus:ring-2 focus:ring-primary-500"
              placeholder="Start Date"
            />
          </div>

          <div className="relative">
            <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 dark:bg-gray-700 text-gray-900 dark:text-white dark:text-white focus:ring-2 focus:ring-primary-500"
              placeholder="End Date"
            />
          </div>
        </div>

        <div className="flex items-center justify-between text-sm text-gray-600 dark:text-gray-300 dark:text-gray-400">
          <span>Showing {filteredLogs.length} of {logs.length} entries</span>
          {(searchTerm || actionFilter !== 'ALL' || entityFilter !== 'ALL' || startDate || endDate) && (
            <button
              onClick={() => {
                setSearchTerm('');
                setActionFilter('ALL');
                setEntityFilter('ALL');
                setStartDate('');
                setEndDate('');
              }}
              className="text-primary-600 hover:text-primary-700"
            >
              Clear Filters
            </button>
          )}
        </div>
      </div>

      <div className="bg-white dark:bg-gray-800 dark:bg-gray-800 rounded-lg shadow-md overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 dark:bg-gray-700 dark:bg-gray-700">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 dark:text-gray-300 uppercase tracking-wider">
                  Timestamp
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 dark:text-gray-300 uppercase tracking-wider">
                  User
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 dark:text-gray-300 uppercase tracking-wider">
                  Action
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 dark:text-gray-300 uppercase tracking-wider">
                  Table
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 dark:text-gray-300 uppercase tracking-wider">
                  Changes
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
              {filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-gray-500 dark:text-gray-400 dark:text-gray-400">
                    No audit logs found
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log) => {
                  const user = log.user_id ? users[log.user_id] : null;
                  return (
                    <tr
                      key={log.id}
                      onClick={() => setSelectedLog(log)}
                      className="hover:bg-gray-50 dark:hover:bg-gray-700 dark:bg-gray-700 dark:hover:bg-gray-700 cursor-pointer transition-colors"
                    >
                      <td className="px-4 py-3 text-sm text-gray-900 dark:text-white dark:text-gray-100 whitespace-nowrap">
                        {new Date(log.created_at).toLocaleString()}
                      </td>
                      <td className="px-4 py-3 text-sm">
                        <div className="flex items-center gap-2">
                          <User className="h-4 w-4 text-gray-400" />
                          <div>
                            <div className="font-medium text-gray-900 dark:text-white dark:text-gray-100">
                              {user?.full_name || 'System'}
                            </div>
                            <div className="text-xs text-gray-500 dark:text-gray-400 dark:text-gray-400">
                              {user?.email || 'N/A'}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-sm">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${getActionColor(log.action)}`}>
                          {log.action}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm font-mono text-gray-700 dark:text-gray-300 dark:text-gray-300">
                        {log.entity_type}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-300 dark:text-gray-400">
                        <div className="flex items-center justify-between">
                          <div className="max-w-md truncate">
                            {getChangesSummary(log)}
                          </div>
                          <ChevronRight className="h-4 w-4 text-gray-400 flex-shrink-0" />
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-primary-50 dark:bg-primary-900/20 border border-primary-200 dark:border-primary-800 rounded-lg p-4">
        <div className="flex gap-3">
          <Activity className="h-5 w-5 text-primary-600 dark:text-primary-400 flex-shrink-0 mt-0.5" />
          <div>
            <h3 className="font-medium text-primary-900 dark:text-primary-100">About Audit Logs</h3>
            <p className="text-sm text-primary-700 dark:text-primary-300 mt-1">
              All user actions are automatically tracked. This includes creating, updating, and deleting records across all tables.
              Audit logs are retained for compliance and security monitoring purposes.
            </p>
          </div>
        </div>
      </div>

      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 dark:bg-gray-800 rounded-lg shadow-2xl max-w-lg w-full p-6">
            <div className="flex items-start gap-4 mb-6">
              <div className="p-3 bg-red-100 dark:bg-red-900/30 rounded-full">
                <Trash2 className="h-6 w-6 text-red-600 dark:text-red-400" />
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-bold text-gray-900 dark:text-white dark:text-white mb-2">
                  Delete Filtered Entries
                </h3>
                <p className="text-sm text-gray-600 dark:text-gray-300 dark:text-gray-400">
                  Are you sure you want to delete <strong>{filteredLogs.length}</strong> audit log entries?
                  This action cannot be undone.
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setShowDeleteConfirm(false)}
                disabled={deleting}
                className="px-4 py-2 text-gray-700 dark:text-gray-300 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 dark:bg-gray-700 dark:hover:bg-gray-700 rounded-lg transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteFilteredEntries}
                disabled={deleting}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50 flex items-center gap-2"
              >
                {deleting ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                    Deleting...
                  </>
                ) : (
                  <>
                    <Trash2 className="h-4 w-4" />
                    Delete {filteredLogs.length} Entries
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {selectedLog && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 dark:bg-gray-800 rounded-lg shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col">
            <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700 dark:border-gray-700">
              <div>
                <h2 className="text-xl font-bold text-gray-900 dark:text-white dark:text-white flex items-center gap-2">
                  <Activity className="h-6 w-6" />
                  Audit Log Details
                </h2>
                <p className="text-sm text-gray-600 dark:text-gray-300 dark:text-gray-400 mt-1">
                  {new Date(selectedLog.created_at).toLocaleString()}
                </p>
              </div>
              <button
                onClick={() => setSelectedLog(null)}
                className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 dark:bg-gray-700 dark:hover:bg-gray-700 rounded-lg transition-colors"
              >
                <X className="h-5 w-5 text-gray-500 dark:text-gray-400 dark:text-gray-400" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300 dark:text-gray-300">User</label>
                  <div className="flex items-center gap-2 p-3 bg-gray-50 dark:bg-gray-700 dark:bg-gray-700 rounded-lg">
                    <User className="h-4 w-4 text-gray-400" />
                    <div>
                      <div className="font-medium text-gray-900 dark:text-white dark:text-gray-100">
                        {selectedLog.user_id ? users[selectedLog.user_id]?.full_name || 'Unknown' : 'System'}
                      </div>
                      <div className="text-xs text-gray-500 dark:text-gray-400 dark:text-gray-400">
                        {selectedLog.user_id ? users[selectedLog.user_id]?.email || 'N/A' : 'Automated'}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300 dark:text-gray-300">Action</label>
                  <div className="p-3 bg-gray-50 dark:bg-gray-700 dark:bg-gray-700 rounded-lg">
                    <span className={`px-3 py-1 rounded-full text-sm font-medium ${getActionColor(selectedLog.action)}`}>
                      {selectedLog.action}
                    </span>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300 dark:text-gray-300">Table</label>
                  <div className="p-3 bg-gray-50 dark:bg-gray-700 dark:bg-gray-700 rounded-lg font-mono text-gray-900 dark:text-white dark:text-gray-100">
                    {selectedLog.entity_type}
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300 dark:text-gray-300">Record ID</label>
                  <div className="p-3 bg-gray-50 dark:bg-gray-700 dark:bg-gray-700 rounded-lg font-mono text-sm text-gray-900 dark:text-white dark:text-gray-100 truncate">
                    {selectedLog.entity_id || 'N/A'}
                  </div>
                </div>
              </div>

              {selectedLog.action === 'INSERT' && selectedLog.details.new && (
                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300 dark:text-gray-300">New Data</label>
                  <div className="p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
                    <pre className="text-xs font-mono text-gray-900 dark:text-white dark:text-gray-100 overflow-x-auto whitespace-pre-wrap">
                      {JSON.stringify(selectedLog.details.new, null, 2)}
                    </pre>
                  </div>
                </div>
              )}

              {selectedLog.action === 'DELETE' && selectedLog.details.old && (
                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300 dark:text-gray-300">Deleted Data</label>
                  <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
                    <pre className="text-xs font-mono text-gray-900 dark:text-white dark:text-gray-100 overflow-x-auto whitespace-pre-wrap">
                      {JSON.stringify(selectedLog.details.old, null, 2)}
                    </pre>
                  </div>
                </div>
              )}

              {selectedLog.action === 'UPDATE' && (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-700 dark:text-gray-300 dark:text-gray-300">Changes</label>
                    <div className="space-y-2">
                      {selectedLog.details.old && selectedLog.details.new && (
                        Object.keys(selectedLog.details.new).map((key) => {
                          const oldValue = selectedLog.details.old?.[key];
                          const newValue = selectedLog.details.new?.[key];

                          if (oldValue === newValue || key === 'updated_at') {
                            return null;
                          }

                          return (
                            <div key={key} className="p-4 bg-gray-50 dark:bg-gray-700 dark:bg-gray-700 rounded-lg">
                              <div className="font-medium text-gray-900 dark:text-white dark:text-gray-100 mb-2">
                                {key}
                              </div>
                              <div className="grid grid-cols-2 gap-4">
                                <div>
                                  <div className="text-xs text-gray-500 dark:text-gray-400 dark:text-gray-400 mb-1">Old Value</div>
                                  <div className="p-2 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded text-sm">
                                    <pre className="font-mono text-gray-900 dark:text-white dark:text-gray-100 whitespace-pre-wrap break-words">
                                      {oldValue === null ? 'null' : oldValue === undefined ? 'undefined' : typeof oldValue === 'object' ? JSON.stringify(oldValue, null, 2) : String(oldValue)}
                                    </pre>
                                  </div>
                                </div>
                                <div>
                                  <div className="text-xs text-gray-500 dark:text-gray-400 dark:text-gray-400 mb-1">New Value</div>
                                  <div className="p-2 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded text-sm">
                                    <pre className="font-mono text-gray-900 dark:text-white dark:text-gray-100 whitespace-pre-wrap break-words">
                                      {newValue === null ? 'null' : newValue === undefined ? 'undefined' : typeof newValue === 'object' ? JSON.stringify(newValue, null, 2) : String(newValue)}
                                    </pre>
                                  </div>
                                </div>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-3 p-6 border-t border-gray-200 dark:border-gray-700 dark:border-gray-700 bg-gray-50 dark:bg-gray-700 dark:bg-gray-900">
              <button
                onClick={() => setSelectedLog(null)}
                className="px-4 py-2 text-gray-700 dark:text-gray-300 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-800 rounded-lg transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
