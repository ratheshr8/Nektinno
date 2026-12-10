import { useState, useEffect } from 'react';
import { Plus, Trash2, IndianRupee, Save, X, Calendar } from 'lucide-react';
import { apiClient } from '../../lib/api-client';
import { useAuth } from '../../contexts/AuthContext';

interface OpexEntry {
  id: string;
  date: string;
  category: string;
  amount: number;
  description: string;
  payment_method: string;
  vendor: string;
  reference_number: string;
  currency: string;
  created_at: string;
}

interface OpexTabProps {
  pondId: string;
  onFormChange?: (hasChanges: boolean) => void;
  onFormSaved?: () => void;
}

const EXPENSE_CATEGORIES = [
  'Feed',
  'Seed/PL',
  'Labor',
  'Electricity',
  'Fuel',
  'Equipment',
  'Maintenance',
  'Chemicals',
  'Testing',
  'Transport',
  'Insurance',
  'Rent',
  'Pond Preparation',
  'Minerals',
  'Probiotics',
  'Manpower',
  'Aerator Rent',
  'Genset',
  'Harvest Charges',
  'Admin Expense',
  'Other Expenses',
];

const PAYMENT_METHODS = [
  'Cash',
  'Bank Transfer',
  'Cheque',
  'UPI',
  'Card',
  'Other',
];

export const OpexTab = ({ pondId, onFormChange, onFormSaved }: OpexTabProps) => {
  const { user } = useAuth();
  const [entries, setEntries] = useState<OpexEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [saving, setSaving] = useState(false);

  const [formData, setFormData] = useState({
    date: new Date().toISOString().split('T')[0],
    category: 'Feed',
    amount: '',
    description: '',
    payment_method: 'Cash',
    vendor: '',
    reference_number: '',
  });
  const [initialFormData, setInitialFormData] = useState(formData);

  useEffect(() => {
    loadEntries();
  }, [pondId]);

  useEffect(() => {
    if (!showAddForm) {
      onFormChange?.(false);
      return;
    }

    const hasChanges = JSON.stringify(formData) !== JSON.stringify(initialFormData);
    onFormChange?.(hasChanges);
  }, [formData, initialFormData, showAddForm, onFormChange]);

  const loadEntries = async () => {
    try {
      const data = await apiClient.opex.listByPond(pondId);
      const entriesList = Array.isArray(data) ? data : [];
      const sorted = entriesList.sort(
        (a: any, b: any) => new Date(b.date).getTime() - new Date(a.date).getTime()
      );
      setEntries(sorted);
    } catch (error) {
      console.error('Error loading expense entries:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !formData.amount) return;

    setSaving(true);
    try {
      await apiClient.opex.create({
        pond_id: pondId,
        date: formData.date,
        category: formData.category,
        amount: parseFloat(formData.amount),
        currency: '₹',
        description: formData.description,
        payment_method: formData.payment_method,
        vendor: formData.vendor,
        reference_number: formData.reference_number,
        created_by: user.id,
      });

      const resetData = {
        date: new Date().toISOString().split('T')[0],
        category: 'Feed',
        amount: '',
        description: '',
        payment_method: 'Cash',
        vendor: '',
        reference_number: '',
      };
      setFormData(resetData);
      setInitialFormData(resetData);
      setShowAddForm(false);
      onFormSaved?.();
      loadEntries();
    } catch (error) {
      console.error('Error adding expense entry:', error);
      alert('Failed to add expense entry');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this expense entry?')) return;

    try {
      await apiClient.opex.delete(id);
      loadEntries();
    } catch (error) {
      console.error('Error deleting expense entry:', error);
      alert('Failed to delete expense entry');
    }
  };

  const totalExpense = entries.reduce((sum, entry) => sum + Number(entry.amount), 0);

  const getCategoryColor = (category: string) => {
    const colors: { [key: string]: string } = {
      'Feed': 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300',
      'Seed': 'bg-primary-100 dark:bg-primary-900/30 text-primary-800 dark:text-primary-300',
      'Electricity': 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300',
      'Manpower': 'bg-purple-100 dark:bg-purple-900/30 text-purple-800 dark:text-purple-300',
      'Fuel': 'bg-orange-100 dark:bg-orange-900/30 text-orange-800 dark:text-orange-300',
    };
    return colors[category] || 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-300';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white dark:text-white">Operating Expenses (OPEX)</h3>
          <p className="text-sm text-gray-600 dark:text-gray-300 dark:text-gray-400 mt-1">Track all pond operating expenses</p>
        </div>
        <button
          onClick={() => {
            if (!showAddForm) {
              setInitialFormData({ ...formData });
            } else {
              const resetData = {
                date: new Date().toISOString().split('T')[0],
                category: 'Feed',
                amount: '',
                description: '',
                payment_method: 'Cash',
                vendor: '',
                reference_number: '',
              };
              setFormData(resetData);
              setInitialFormData(resetData);
              onFormSaved?.();
            }
            setShowAddForm(!showAddForm);
          }}
          className="flex items-center space-x-2 px-4 py-2 bg-gradient-to-r from-primary-500 to-primary-900 text-white rounded-lg hover:shadow-lg hover:shadow-primary-500/50 transition-all font-medium"
        >
          {showAddForm ? (
            <>
              <X className="w-4 h-4" />
              <span>Cancel</span>
            </>
          ) : (
            <>
              <Plus className="w-4 h-4" />
              <span>Add Expense</span>
            </>
          )}
        </button>
      </div>

      {showAddForm && (
        <div className="bg-white dark:bg-gray-800 dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 dark:border-gray-700 p-6">
          <h4 className="text-lg font-semibold text-gray-900 dark:text-white dark:text-white mb-4">Add New Expense</h4>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 dark:text-gray-300 mb-2">
                  Date
                </label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    type="date"
                    value={formData.date}
                    onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                    className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 dark:bg-gray-700 text-gray-900 dark:text-white dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 dark:text-gray-300 mb-2">
                  Category
                </label>
                <select
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 dark:bg-gray-700 text-gray-900 dark:text-white dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  required
                >
                  {EXPENSE_CATEGORIES.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 dark:text-gray-300 mb-2">
                  Amount
                </label>
                <div className="relative">
                  <IndianRupee className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={formData.amount}
                    onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                    className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 dark:bg-gray-700 text-gray-900 dark:text-white dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    placeholder="0.00"
                    required
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 dark:text-gray-300 mb-2">
                  Payment Method
                </label>
                <select
                  value={formData.payment_method}
                  onChange={(e) => setFormData({ ...formData, payment_method: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 dark:bg-gray-700 text-gray-900 dark:text-white dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                >
                  {PAYMENT_METHODS.map((method) => (
                    <option key={method} value={method}>
                      {method}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 dark:text-gray-300 mb-2">
                  Vendor (Optional)
                </label>
                <input
                  type="text"
                  value={formData.vendor}
                  onChange={(e) => setFormData({ ...formData, vendor: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 dark:bg-gray-700 text-gray-900 dark:text-white dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  placeholder="Supplier or vendor name"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 dark:text-gray-300 mb-2">
                Reference Number (Optional)
              </label>
              <input
                type="text"
                value={formData.reference_number}
                onChange={(e) => setFormData({ ...formData, reference_number: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 dark:bg-gray-700 text-gray-900 dark:text-white dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                placeholder="Bill no., invoice no., etc."
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 dark:text-gray-300 mb-2">
                Description (Optional)
              </label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 dark:bg-gray-700 text-gray-900 dark:text-white dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                rows={2}
                placeholder="Additional details about this expense..."
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="flex items-center space-x-2 px-6 py-2 bg-gradient-to-r from-primary-500 to-primary-900 text-white rounded-lg hover:shadow-lg hover:shadow-primary-500/50 transition-all font-medium disabled:opacity-50"
              >
                <Save className="w-4 h-4" />
                <span>{saving ? 'Saving...' : 'Save Expense'}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="bg-gradient-to-r from-cyan-50 to-primary-50 dark:from-cyan-900/20 dark:to-primary-900/20 rounded-lg p-4 border border-cyan-200 dark:border-cyan-800">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs text-gray-600 dark:text-gray-300 dark:text-gray-400">Total Expenses</p>
            <p className="text-2xl font-bold text-gray-900 dark:text-white dark:text-white mt-0.5">
              ₹{totalExpense.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </p>
            <p className="text-xs text-gray-500 dark:text-gray-400 dark:text-gray-400 mt-1">
              {entries.length} {entries.length === 1 ? 'entry' : 'entries'}
            </p>
          </div>
          <div className="w-12 h-12 bg-gradient-to-br from-primary-500 to-primary-900 rounded-full flex items-center justify-center">
            <IndianRupee className="w-6 h-6 text-white" />
          </div>
        </div>
      </div>

      {entries.length === 0 ? (
        <div className="text-center py-12 bg-white dark:bg-gray-800 dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 dark:border-gray-700">
          <IndianRupee className="w-12 h-12 text-gray-400 mx-auto mb-3" />
          <p className="text-gray-600 dark:text-gray-300 dark:text-gray-400">No expense entries yet</p>
          <p className="text-sm text-gray-500 dark:text-gray-500 dark:text-gray-400 mt-1">
            Click "Add Expense" to record your first entry
          </p>
        </div>
      ) : (
        <div className="bg-white dark:bg-gray-800 dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 dark:border-gray-700 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 dark:bg-gray-700 dark:bg-gray-700/50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 dark:text-gray-400 uppercase tracking-wider">
                    Date
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 dark:text-gray-400 uppercase tracking-wider">
                    Category
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 dark:text-gray-400 uppercase tracking-wider">
                    Amount
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 dark:text-gray-400 uppercase tracking-wider">
                    Vendor
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 dark:text-gray-400 uppercase tracking-wider">
                    Payment
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 dark:text-gray-400 uppercase tracking-wider">
                    Description
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 dark:text-gray-400 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                {entries.map((entry) => (
                  <tr key={entry.id} className="hover:bg-gray-50 dark:hover:bg-gray-700 dark:bg-gray-700 dark:hover:bg-gray-700/30 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900 dark:text-white dark:text-white">
                        {new Date(entry.date).toLocaleDateString('en-IN', {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                        })}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-3 py-1 rounded-full text-xs font-medium ${getCategoryColor(entry.category)}`}>
                        {entry.category}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-semibold text-gray-900 dark:text-white dark:text-white">
                        ₹{Number(entry.amount).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-600 dark:text-gray-300 dark:text-gray-400">
                        {entry.vendor || '-'}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-600 dark:text-gray-300 dark:text-gray-400">
                        {entry.payment_method || '-'}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-600 dark:text-gray-300 dark:text-gray-400 max-w-xs truncate">
                        {entry.description || '-'}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right">
                      <button
                        onClick={() => handleDelete(entry.id)}
                        className="text-red-600 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300 transition-colors"
                        title="Delete"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
