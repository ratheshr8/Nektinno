import { useState, useEffect } from 'react';
import { CheckCircle2, Circle, Clock, XCircle, Search, ChevronLeft, ChevronRight } from 'lucide-react';
import { apiClient } from '../lib/api-client';

interface Task {
  id: string;
  category: string;
  recommendation: string;
  applications: string;
  assigned_to: string | null;
  assignee_name?: string;
  pond_id: string;
  pond_name?: string;
  review: 'YTD' | 'Done' | 'Onhold' | 'Delayed';
  reason: string;
  date: string;
  doc: number;
  deadline: string | null;
  created_at: string;
}

const ITEMS_PER_PAGE = 10;

export const TaskManagement = () => {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'YTD' | 'Onhold' | 'Done'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    fetchTasks();
  }, [filter]);

  const fetchTasks = async () => {
    try {
      setLoading(true);
      const [ponds, employees] = await Promise.all([
        apiClient.ponds.list().catch(() => []),
        apiClient.employees.list().catch(() => []),
      ]);

      const pondsList = Array.isArray(ponds) ? ponds : [];
      const employeesList = Array.isArray(employees) ? employees : [];
      const employeeMap = new Map(employeesList.map((e: any) => [e.id, e.full_name]));
      const pondMap = new Map(pondsList.map((p: any) => [p.id, p.name]));

      const recommendationLists = await Promise.all(
        pondsList.map((pond: any) =>
          apiClient.recommendations.listByPond(pond.id).catch(() => [])
        )
      );

      const allRecommendations = recommendationLists.flatMap((list) =>
        Array.isArray(list) ? list : []
      );

      const filtered = filter === 'all'
        ? allRecommendations
        : allRecommendations.filter((task: any) => task.review === filter);

      const formattedTasks = filtered
        .sort((a: any, b: any) => new Date(b.date || b.created_at).getTime() - new Date(a.date || a.created_at).getTime())
        .map((task: any) => ({
          id: task.id,
          category: task.category || task.type || '',
          recommendation: task.recommendation || task.title || '',
          applications: task.applications || '',
          assigned_to: task.assigned_to,
          assignee_name: task.employee?.full_name || employeeMap.get(task.assigned_to),
          pond_id: task.pond_id,
          pond_name: task.pond_name || pondMap.get(task.pond_id),
          review: task.review || task.status || 'YTD',
          reason: task.reason || '',
          date: task.date || task.created_at,
          doc: task.doc || 0,
          deadline: task.deadline,
          created_at: task.created_at,
        }));

      setTasks(formattedTasks);
    } catch (error) {
      console.error('Error fetching tasks:', error);
    } finally {
      setLoading(false);
    }
  };

  const updateTaskStatus = async (taskId: string, newStatus: Task['review']) => {
    try {
      await apiClient.recommendations.update(taskId, { review: newStatus });
      fetchTasks();
    } catch (error) {
      console.error('Error updating task status:', error);
    }
  };

  const getStatusIcon = (review: string) => {
    switch (review) {
      case 'Done':
        return <CheckCircle2 className="w-5 h-5 text-green-600" />;
      case 'Onhold':
        return <Clock className="w-5 h-5 text-yellow-600" />;
      case 'Delayed':
        return <XCircle className="w-5 h-5 text-red-600" />;
      default:
        return <Circle className="w-5 h-5 text-primary-400" />;
    }
  };

  const getStatusColor = (review: string) => {
    switch (review) {
      case 'Done':
        return 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300';
      case 'Onhold':
        return 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300';
      case 'Delayed':
        return 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300';
      default:
        return 'bg-primary-100 dark:bg-primary-900/30 text-primary-800 dark:text-primary-300';
    }
  };

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'Disease Medicine':
        return 'text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20';
      case 'DO Medicine':
        return 'text-orange-600 dark:text-orange-400 bg-orange-50 dark:bg-orange-900/20';
      case 'Minerals':
      case 'Probiotics':
        return 'text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-900/20';
      case 'Feedmix':
        return 'text-primary-600 dark:text-primary-400 bg-primary-50 dark:bg-primary-900/20';
      default:
        return 'text-gray-600 dark:text-gray-400 bg-gray-50 dark:bg-gray-900/20';
    }
  };

  const filteredTasks = tasks.filter(task => {
    const searchLower = searchQuery.toLowerCase();
    return (
      task.recommendation.toLowerCase().includes(searchLower) ||
      task.category.toLowerCase().includes(searchLower) ||
      task.pond_name?.toLowerCase().includes(searchLower) ||
      task.assignee_name?.toLowerCase().includes(searchLower) ||
      task.applications.toLowerCase().includes(searchLower)
    );
  });

  const totalPages = Math.ceil(filteredTasks.length / ITEMS_PER_PAGE);
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const paginatedTasks = filteredTasks.slice(startIndex, startIndex + ITEMS_PER_PAGE);

  const ytdCount = tasks.filter(t => t.review === 'YTD').length;
  const onholdCount = tasks.filter(t => t.review === 'Onhold').length;
  const doneCount = tasks.filter(t => t.review === 'Done').length;

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, filter]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500 dark:text-gray-400 dark:text-gray-400">Loading tasks...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white dark:text-white">Tasks</h1>
          <p className="text-gray-600 dark:text-gray-300 dark:text-gray-400 mt-1">
            {ytdCount} to do, {onholdCount} on hold, {doneCount} completed
          </p>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            placeholder="Search tasks..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 dark:bg-gray-800 text-gray-900 dark:text-white dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
          />
        </div>
        <div className="flex items-center space-x-2">
          <button
            onClick={() => setFilter('all')}
            className={`px-4 py-2 rounded-lg font-medium transition-colors text-sm ${
              filter === 'all'
                ? 'bg-primary-600 text-white'
                : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
            }`}
          >
            All
          </button>
          <button
            onClick={() => setFilter('YTD')}
            className={`px-4 py-2 rounded-lg font-medium transition-colors text-sm ${
              filter === 'YTD'
                ? 'bg-primary-600 text-white'
                : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
            }`}
          >
            To Do {ytdCount > 0 && <span className="ml-1">({ytdCount})</span>}
          </button>
          <button
            onClick={() => setFilter('Onhold')}
            className={`px-4 py-2 rounded-lg font-medium transition-colors text-sm ${
              filter === 'Onhold'
                ? 'bg-primary-600 text-white'
                : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
            }`}
          >
            On Hold {onholdCount > 0 && <span className="ml-1">({onholdCount})</span>}
          </button>
          <button
            onClick={() => setFilter('Done')}
            className={`px-4 py-2 rounded-lg font-medium transition-colors text-sm ${
              filter === 'Done'
                ? 'bg-primary-600 text-white'
                : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
            }`}
          >
            Done
          </button>
        </div>
      </div>

      {filteredTasks.length === 0 ? (
        <div className="bg-white dark:bg-gray-800 dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 dark:border-gray-700 p-12 text-center">
          <CheckCircle2 className="w-16 h-16 text-gray-300 dark:text-gray-600 dark:text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 dark:text-white dark:text-white mb-2">No tasks found</h3>
          <p className="text-gray-600 dark:text-gray-300 dark:text-gray-400">
            {searchQuery ? 'Try adjusting your search' :
              filter === 'YTD'
              ? "There are no pending tasks"
              : filter === 'Onhold'
              ? "There are no tasks on hold"
              : filter === 'Done'
              ? "No completed tasks yet"
              : "No tasks available"
            }
          </p>
        </div>
      ) : (
        <>
          <div className="bg-white dark:bg-gray-800 dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 dark:border-gray-700 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 dark:bg-gray-700 dark:bg-gray-900 border-b border-gray-200 dark:border-gray-700 dark:border-gray-700">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 dark:text-gray-400 uppercase tracking-wider">
                      Status
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 dark:text-gray-400 uppercase tracking-wider">
                      Task
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 dark:text-gray-400 uppercase tracking-wider">
                      Category
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 dark:text-gray-400 uppercase tracking-wider">
                      Pond
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 dark:text-gray-400 uppercase tracking-wider">
                      Assigned To
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 dark:text-gray-400 uppercase tracking-wider">
                      DOC
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 dark:text-gray-400 uppercase tracking-wider">
                      Date
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 dark:text-gray-400 uppercase tracking-wider">
                      Deadline
                    </th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 dark:text-gray-400 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                  {paginatedTasks.map((task) => (
                    <tr key={task.id} className="hover:bg-gray-50 dark:hover:bg-gray-700 dark:bg-gray-700 dark:hover:bg-gray-700/50 transition-colors">
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(task.review)}`}>
                          {task.review}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="text-sm font-medium text-gray-900 dark:text-white dark:text-white">
                          {task.recommendation}
                        </div>
                        {task.applications && (
                          <div className="text-xs text-gray-500 dark:text-gray-400 dark:text-gray-400 mt-0.5">
                            {task.applications}
                          </div>
                        )}
                        {task.reason && (
                          <div className="text-xs text-gray-500 dark:text-gray-400 dark:text-gray-400 mt-0.5">
                            Reason: {task.reason}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className={`inline-flex items-center px-2 py-1 rounded text-xs font-medium ${getCategoryColor(task.category)}`}>
                          {task.category}
                        </span>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900 dark:text-white dark:text-white">
                        {task.pond_name || '-'}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900 dark:text-white dark:text-white">
                        {task.assignee_name || '-'}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900 dark:text-white dark:text-white">
                        {task.doc}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900 dark:text-white dark:text-white">
                        {new Date(task.date).toLocaleDateString('en-IN')}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900 dark:text-white dark:text-white">
                        {task.deadline ? new Date(task.deadline).toLocaleDateString('en-IN') : '-'}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-right text-sm">
                        {task.review !== 'Done' && (
                          <div className="flex items-center justify-end space-x-2">
                            {task.review === 'YTD' && (
                              <button
                                onClick={() => updateTaskStatus(task.id, 'Onhold')}
                                className="px-3 py-1 bg-yellow-600 text-white rounded hover:bg-yellow-700 transition-colors text-xs font-medium"
                              >
                                Hold
                              </button>
                            )}
                            <button
                              onClick={() => updateTaskStatus(task.id, 'Done')}
                              className="px-3 py-1 bg-green-600 text-white rounded hover:bg-green-700 transition-colors text-xs font-medium"
                            >
                              Done
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-between bg-white dark:bg-gray-800 dark:bg-gray-800 px-4 py-3 rounded-lg border border-gray-200 dark:border-gray-700 dark:border-gray-700">
              <div className="text-sm text-gray-700 dark:text-gray-300 dark:text-gray-300">
                Showing <span className="font-medium">{startIndex + 1}</span> to{' '}
                <span className="font-medium">{Math.min(startIndex + ITEMS_PER_PAGE, filteredTasks.length)}</span> of{' '}
                <span className="font-medium">{filteredTasks.length}</span> results
              </div>
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                  disabled={currentPage === 1}
                  className="px-3 py-1 border border-gray-300 dark:border-gray-600 rounded-lg text-sm font-medium text-gray-700 dark:text-gray-300 dark:text-gray-300 bg-white dark:bg-gray-800 dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 dark:bg-gray-700 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="text-sm text-gray-700 dark:text-gray-300 dark:text-gray-300">
                  Page {currentPage} of {totalPages}
                </span>
                <button
                  onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                  disabled={currentPage === totalPages}
                  className="px-3 py-1 border border-gray-300 dark:border-gray-600 rounded-lg text-sm font-medium text-gray-700 dark:text-gray-300 dark:text-gray-300 bg-white dark:bg-gray-800 dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 dark:bg-gray-700 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};
