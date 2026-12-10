import { useState, useEffect } from 'react';
import { Plus, Trash2, Edit2, X } from 'lucide-react';
import { apiClient } from '../../lib/api-client';
import { useAuth } from '../../contexts/AuthContext';

interface Recommendation {
  id: string;
  pond_id: string;
  date: string;
  doc: number;
  category: string;
  recommendation: string;
  applications: string;
  review: string;
  reason: string;
  assigned_to: string | null;
  deadline: string | null;
  created_at: string;
  employee?: {
    full_name: string;
  };
}

interface Employee {
  id: string;
  full_name: string;
  employee_code: string;
}

const CATEGORIES = [
  'Minerals',
  'Probiotics',
  'Feedmix',
  'DO Medicine',
  'Soil Mix',
  'Disease Medicine',
  'Water Mix',
  'Salt'
];

const RECOMMENDATIONS_BY_CATEGORY: Record<string, string[]> = {
  'Feedmix': ['Azomax', 'Vinmos', 'Exorich', 'Potash', 'Kcl', 'Mgcl', 'CaCl'],
  'Probiotics': ['Superbiotic', 'Super PS', 'Yucca Super', 'Yeast', 'Molasses', 'Gasoneyx'],
  'Minerals': ['Lime', 'Dolamite', 'Gypsum', 'Zeolite', 'Alum', 'Watermin', 'saldo mixtos'],
  'Salt': ['Mgcl', 'Cacl', 'Kcl', 'Nacl'],
  'Disease Medicine': ['Nova white', 'vibrigo', 'Osmin'],
  'DO Medicine': [],
  'Soil Mix': [],
  'Water Mix': []
};

const REVIEW_OPTIONS = ['YTD', 'Done', 'Onhold', 'Delayed'];

interface RecommendationsTabProps {
  pondId: string;
  onFormChange?: (hasChanges: boolean) => void;
  onFormSaved?: () => void;
}

export const RecommendationsTab = ({ pondId, onFormChange, onFormSaved }: RecommendationsTabProps) => {
  const { user } = useAuth();
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [dateOfStocking, setDateOfStocking] = useState<string | null>(null);
  const [initialFormData] = useState({
    date: new Date().toISOString().split('T')[0],
    doc: 0,
    category: '',
    recommendation: '',
    applications: '',
    review: 'YTD',
    reason: '',
    assigned_to: '',
    deadline: '',
  });
  const [formData, setFormData] = useState({
    date: new Date().toISOString().split('T')[0],
    doc: 0,
    category: '',
    recommendation: '',
    applications: '',
    review: 'YTD',
    reason: '',
    assigned_to: '',
    deadline: '',
  });

  useEffect(() => {
    loadDateOfStocking();
    loadRecommendations();
    loadEmployees();
  }, [pondId]);

  useEffect(() => {
    const hasChanges = showForm && (
      formData.date !== initialFormData.date ||
      formData.doc !== initialFormData.doc ||
      formData.category !== initialFormData.category ||
      formData.recommendation !== initialFormData.recommendation ||
      formData.applications !== initialFormData.applications ||
      formData.review !== initialFormData.review ||
      formData.reason !== initialFormData.reason ||
      formData.assigned_to !== initialFormData.assigned_to ||
      formData.deadline !== initialFormData.deadline
    );
    onFormChange?.(hasChanges || editingId !== null);
  }, [formData, showForm, editingId]);

  useEffect(() => {
    if (showForm && dateOfStocking && !editingId) {
      const calculatedDOC = calculateDOC(formData.date);
      if (calculatedDOC !== formData.doc) {
        setFormData(prev => ({ ...prev, doc: calculatedDOC }));
      }
    }
  }, [showForm, dateOfStocking, editingId]);

  const loadDateOfStocking = async () => {
    try {
      const data = await apiClient.seedSelections.listByPond(pondId);
      const records = Array.isArray(data) ? data : [];
      const latest = records.sort((a: any, b: any) =>
        new Date(b.date_of_stocking || 0).getTime() - new Date(a.date_of_stocking || 0).getTime()
      )[0];
      if (latest?.date_of_stocking) {
        setDateOfStocking(latest.date_of_stocking);
      }
    } catch (error) {
      console.error('Error loading date of stocking:', error);
    }
  };

  const loadRecommendations = async () => {
    try {
      const [recs, employeesData] = await Promise.all([
        apiClient.recommendations.listByPond(pondId),
        apiClient.employees.list().catch(() => []),
      ]);

      const employeesList = Array.isArray(employeesData) ? employeesData : [];
      const employeeMap = new Map(employeesList.map((e: any) => [e.id, e.full_name]));

      const recommendationsList = (Array.isArray(recs) ? recs : [])
        .sort((a: any, b: any) =>
          new Date(b.date || b.created_at).getTime() - new Date(a.date || a.created_at).getTime()
        )
        .map((rec: any) => ({
          ...rec,
          employee: rec.employee || (rec.assigned_to
            ? { full_name: employeeMap.get(rec.assigned_to) || '' }
            : undefined),
        }));

      setRecommendations(recommendationsList);
    } catch (error) {
      console.error('Error loading recommendations:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadEmployees = async () => {
    try {
      const data = await apiClient.employees.list();
      const employeesList = (Array.isArray(data) ? data : [])
        .filter((e: any) => e.status === 'active')
        .sort((a: any, b: any) => (a.full_name || '').localeCompare(b.full_name || ''));
      setEmployees(employeesList);
    } catch (error) {
      console.error('Error loading employees:', error);
    }
  };

  const calculateDOC = (date: string): number => {
    if (!dateOfStocking) return 0;
    const stockDate = new Date(dateOfStocking);
    const currentDate = new Date(date);
    const diffTime = currentDate.getTime() - stockDate.getTime();
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    return diffDays >= 0 ? diffDays : 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingId) {
        await apiClient.recommendations.update(editingId, {
          date: formData.date,
          doc: formData.doc,
          category: formData.category,
          recommendation: formData.recommendation,
          applications: formData.applications,
          review: formData.review,
          reason: formData.reason,
          assigned_to: formData.assigned_to || null,
          deadline: formData.deadline || null,
        });
      } else {
        await apiClient.recommendations.create({
          pond_id: pondId,
          date: formData.date,
          doc: formData.doc,
          category: formData.category,
          recommendation: formData.recommendation,
          applications: formData.applications,
          review: formData.review,
          reason: formData.reason,
          assigned_to: formData.assigned_to || null,
          deadline: formData.deadline || null,
          created_by: user?.id,
        });
      }

      resetForm();
      loadRecommendations();
    } catch (error) {
      console.error('Error saving recommendation:', error);
    }
  };

  const handleEdit = (rec: Recommendation) => {
    setFormData({
      date: rec.date,
      doc: rec.doc,
      category: rec.category,
      recommendation: rec.recommendation,
      applications: rec.applications,
      review: rec.review,
      reason: rec.reason,
      assigned_to: rec.assigned_to || '',
      deadline: rec.deadline || '',
    });
    setEditingId(rec.id);
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this recommendation?')) return;
    try {
      await apiClient.recommendations.delete(id);
      loadRecommendations();
    } catch (error) {
      console.error('Error deleting recommendation:', error);
    }
  };

  const resetForm = () => {
    setFormData({
      date: new Date().toISOString().split('T')[0],
      doc: 0,
      category: '',
      recommendation: '',
      applications: '',
      review: 'YTD',
      reason: '',
      assigned_to: '',
      deadline: '',
    });
    setEditingId(null);
    setShowForm(false);
    onFormSaved?.();
  };

  const handleCategoryChange = (category: string) => {
    setFormData({
      ...formData,
      category,
      recommendation: ''
    });
  };

  if (loading) return <div className="text-center py-8">Loading...</div>;

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Recommendations & Tasks</h3>
        <button
          onClick={() => {
            if (showForm) {
              resetForm();
            } else {
              setShowForm(true);
            }
          }}
          className="flex items-center space-x-2 bg-primary-600 text-white px-4 py-2 rounded-lg hover:bg-primary-700 transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>{showForm ? 'Cancel' : 'Add Recommendation'}</span>
        </button>
      </div>

      {!dateOfStocking && (
        <div className="mb-4 p-4 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg">
          <p className="text-sm text-yellow-800 dark:text-yellow-200">
            Please add Date of Stocking in Seed Selection tab first to enable automatic DOC calculation.
          </p>
        </div>
      )}

      {showForm && (
        <form onSubmit={handleSubmit} className="bg-gray-50 dark:bg-gray-700 p-6 rounded-lg mb-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Date</label>
              <input
                type="date"
                value={formData.date}
                onChange={(e) => {
                  const newDate = e.target.value;
                  const calculatedDOC = calculateDOC(newDate);
                  setFormData({ ...formData, date: newDate, doc: calculatedDOC });
                }}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                DOC
                <span className="text-xs text-gray-500 dark:text-gray-400 ml-2">(auto-calculated from Date of Stocking)</span>
              </label>
              <input
                type="number"
                value={formData.doc}
                onChange={(e) => setFormData({ ...formData, doc: parseInt(e.target.value) || 0 })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 bg-gray-100 dark:bg-gray-600"
                min="0"
                readOnly
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Category</label>
              <select
                value={formData.category}
                onChange={(e) => handleCategoryChange(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                required
              >
                <option value="">Select Category</option>
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Recommendation</label>
              {formData.category === 'DO Medicine' ||
               formData.category === 'Soil Mix' ||
               formData.category === 'Water Mix' ? (
                <input
                  type="text"
                  value={formData.recommendation}
                  onChange={(e) => setFormData({ ...formData, recommendation: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                  placeholder="Enter recommendation"
                  required
                />
              ) : (
                <select
                  value={formData.recommendation}
                  onChange={(e) => setFormData({ ...formData, recommendation: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                  required
                  disabled={!formData.category}
                >
                  <option value="">Select Recommendation</option>
                  {formData.category && RECOMMENDATIONS_BY_CATEGORY[formData.category]?.map((rec) => (
                    <option key={rec} value={rec}>
                      {rec}
                    </option>
                  ))}
                </select>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Applications</label>
              <input
                type="text"
                value={formData.applications}
                onChange={(e) => setFormData({ ...formData, applications: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                placeholder="Enter applications"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Review</label>
              <select
                value={formData.review}
                onChange={(e) => setFormData({ ...formData, review: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                required
              >
                {REVIEW_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Reason</label>
              <input
                type="text"
                value={formData.reason}
                onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                placeholder="Enter reason"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Assign To</label>
              <select
                value={formData.assigned_to}
                onChange={(e) => setFormData({ ...formData, assigned_to: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
              >
                <option value="">Unassigned</option>
                {employees.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.full_name} ({emp.employee_code})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Deadline</label>
              <input
                type="date"
                value={formData.deadline}
                onChange={(e) => setFormData({ ...formData, deadline: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
              />
            </div>
          </div>
          <div className="flex space-x-2">
            <button
              type="submit"
              className="bg-primary-600 text-white px-6 py-2 rounded-lg hover:bg-primary-700 transition-colors"
            >
              {editingId ? 'Update' : 'Create'} Recommendation
            </button>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="bg-gray-300 text-gray-700 dark:text-gray-300 px-6 py-2 rounded-lg hover:bg-gray-400 transition-colors"
              >
                Cancel Edit
              </button>
            )}
          </div>
        </form>
      )}

      {recommendations.length === 0 ? (
        <div className="text-center py-12 bg-gray-50 dark:bg-gray-700 rounded-lg">
          <p className="text-gray-600 dark:text-gray-300">No recommendations yet</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse bg-white dark:bg-gray-800 rounded-lg overflow-hidden shadow">
            <thead className="bg-gray-100 dark:bg-gray-700">
              <tr>
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700 dark:text-gray-300 border-b">Date</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700 dark:text-gray-300 border-b">DOC</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700 dark:text-gray-300 border-b">Category</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700 dark:text-gray-300 border-b">Recommendation</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700 dark:text-gray-300 border-b">Applications</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700 dark:text-gray-300 border-b">Review</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700 dark:text-gray-300 border-b">Reason</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700 dark:text-gray-300 border-b">Assigned To</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700 dark:text-gray-300 border-b">Deadline</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700 dark:text-gray-300 border-b">Actions</th>
              </tr>
            </thead>
            <tbody>
              {recommendations.map((rec) => (
                <tr key={rec.id} className="border-b hover:bg-gray-50 dark:hover:bg-gray-700 dark:bg-gray-700">
                  <td className="px-4 py-3 text-sm text-gray-900 dark:text-white">
                    {new Date(rec.date).toLocaleDateString('en-IN')}
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-900 dark:text-white">{rec.doc}</td>
                  <td className="px-4 py-3 text-sm text-gray-900 dark:text-white">{rec.category}</td>
                  <td className="px-4 py-3 text-sm text-gray-900 dark:text-white">{rec.recommendation}</td>
                  <td className="px-4 py-3 text-sm text-gray-900 dark:text-white">{rec.applications}</td>
                  <td className="px-4 py-3 text-sm">
                    <span className={`px-2 py-1 rounded text-xs font-medium ${
                      rec.review === 'Done' ? 'bg-green-100 text-green-800' :
                      rec.review === 'YTD' ? 'bg-primary-100 text-primary-800' :
                      rec.review === 'Onhold' ? 'bg-yellow-100 text-yellow-800' :
                      'bg-red-100 text-red-800'
                    }`}>
                      {rec.review}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-900 dark:text-white">{rec.reason}</td>
                  <td className="px-4 py-3 text-sm text-gray-900 dark:text-white">
                    {rec.employee?.full_name || 'Unassigned'}
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-900 dark:text-white">
                    {rec.deadline ? new Date(rec.deadline).toLocaleDateString('en-IN') : '-'}
                  </td>
                  <td className="px-4 py-3 text-sm">
                    <div className="flex space-x-2">
                      <button
                        onClick={() => handleEdit(rec)}
                        className="text-primary-600 hover:text-primary-800"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(rec.id)}
                        className="text-red-600 hover:text-red-800"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
