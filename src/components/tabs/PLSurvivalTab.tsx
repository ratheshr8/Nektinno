import { useState, useEffect } from 'react';
import { Plus, Trash2, CreditCard as Edit } from 'lucide-react';
import { apiClient } from '../../lib/api-client';
import { useAuth } from '../../contexts/AuthContext';

interface PLSurvival {
  id: string;
  test_date: string;
  hatchery_name: string | null;
  breed_line: string | null;
  total_specimens: number | null;
  survival_24hrs: number | null;
  survival_48hrs: number | null;
  survival_72hrs: number | null;
  survival_24hrs_pct: number | null;
  survival_48hrs_pct: number | null;
  survival_72hrs_pct: number | null;
  cumulative_survival: number | null;
  notes: string;
}

interface PLSurvivalTabProps {
  pondId: string;
  onFormChange?: (hasChanges: boolean) => void;
  onFormSaved?: () => void;
}

export const PLSurvivalTab = ({ pondId, onFormChange, onFormSaved }: PLSurvivalTabProps) => {
  const { user } = useAuth();
  const [records, setRecords] = useState<PLSurvival[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [editingRecord, setEditingRecord] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    test_date: new Date().toISOString().split('T')[0],
    hatchery_name: '',
    breed_line: '',
    total_specimens: '',
    survival_24hrs: '',
    survival_48hrs: '',
    survival_72hrs: '',
    notes: '',
  });
  const [initialFormData, setInitialFormData] = useState(formData);

  useEffect(() => {
    loadRecords();
  }, [pondId]);

  useEffect(() => {
    if (!showForm) {
      onFormChange?.(false);
      return;
    }

    const hasChanges = JSON.stringify(formData) !== JSON.stringify(initialFormData);
    onFormChange?.(hasChanges);
  }, [formData, initialFormData, showForm, onFormChange]);

  const loadRecords = async () => {
    try {
      const data = await apiClient.plSurvival.listByPond(pondId);
      const recordsList = Array.isArray(data) ? data : [];
      const sorted = recordsList.sort(
        (a: any, b: any) => new Date(b.test_date).getTime() - new Date(a.test_date).getTime()
      );
      setRecords(sorted);
    } catch (error) {
      console.error('Error loading records:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const totalSpecimens = parseInt(formData.total_specimens);
      const survival24 = parseInt(formData.survival_24hrs);
      const survival48 = parseInt(formData.survival_48hrs);
      const survival72 = parseInt(formData.survival_72hrs);

      const survival24Pct = totalSpecimens > 0 ? (survival24 / totalSpecimens) * 100 : 0;
      const survival48Pct = totalSpecimens > 0 ? (survival48 / totalSpecimens) * 100 : 0;
      const survival72Pct = totalSpecimens > 0 ? (survival72 / totalSpecimens) * 100 : 0;
      const cumulativeSurvival = survival72Pct;

      const dataToSave = {
        test_date: formData.test_date,
        hatchery_name: formData.hatchery_name || null,
        breed_line: formData.breed_line || null,
        total_specimens: totalSpecimens,
        survival_24hrs: survival24,
        survival_48hrs: survival48,
        survival_72hrs: survival72,
        survival_24hrs_pct: survival24Pct,
        survival_48hrs_pct: survival48Pct,
        survival_72hrs_pct: survival72Pct,
        cumulative_survival: cumulativeSurvival,
        notes: formData.notes,
      };

      let error;
      if (editingRecord) {
        await apiClient.plSurvival.update(editingRecord, dataToSave);
      } else {
        await apiClient.plSurvival.create({
          ...dataToSave,
          pond_id: pondId,
          created_by: user?.id,
        });
      }

      if (error) throw error;

      const resetData = {
        test_date: new Date().toISOString().split('T')[0],
        hatchery_name: '',
        breed_line: '',
        total_specimens: '',
        survival_24hrs: '',
        survival_48hrs: '',
        survival_72hrs: '',
        notes: '',
      };
      setFormData(resetData);
      setInitialFormData(resetData);
      setShowForm(false);
      setEditingRecord(null);
      onFormSaved?.();
      loadRecords();
    } catch (error) {
      console.error('Error saving record:', error);
    }
  };

  const handleEdit = (record: PLSurvival) => {
    const editData = {
      test_date: record.test_date,
      hatchery_name: record.hatchery_name || '',
      breed_line: record.breed_line || '',
      total_specimens: record.total_specimens?.toString() || '',
      survival_24hrs: record.survival_24hrs?.toString() || '',
      survival_48hrs: record.survival_48hrs?.toString() || '',
      survival_72hrs: record.survival_72hrs?.toString() || '',
      notes: record.notes || '',
    };
    setFormData(editData);
    setInitialFormData(editData);
    setEditingRecord(record.id);
    setShowForm(true);
  };

  const handleAddNew = () => {
    const newData = {
      test_date: new Date().toISOString().split('T')[0],
      hatchery_name: '',
      breed_line: '',
      total_specimens: '',
      survival_24hrs: '',
      survival_48hrs: '',
      survival_72hrs: '',
      notes: '',
    };
    setFormData(newData);
    setInitialFormData(newData);
    setShowForm(true);
  };

  const handleCancelEdit = () => {
    const resetData = {
      test_date: new Date().toISOString().split('T')[0],
      hatchery_name: '',
      breed_line: '',
      total_specimens: '',
      survival_24hrs: '',
      survival_48hrs: '',
      survival_72hrs: '',
      notes: '',
    };
    setFormData(resetData);
    setInitialFormData(resetData);
    setEditingRecord(null);
    setShowForm(false);
    onFormSaved?.();
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this record?')) return;
    try {
      await apiClient.plSurvival.delete(id);
      loadRecords();
    } catch (error) {
      console.error('Error deleting record:', error);
    }
  };

  if (loading) return <div className="text-center py-8">Loading...</div>;

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">PL Survival Test Records</h3>
        <button
          onClick={() => showForm ? handleCancelEdit() : handleAddNew()}
          className="flex items-center space-x-2 bg-primary-600 text-white px-4 py-2 rounded-lg hover:bg-primary-700 transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>{showForm ? 'Cancel' : 'Add Record'}</span>
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="bg-gray-50 dark:bg-gray-700 p-6 rounded-lg mb-6">
          <h4 className="text-md font-semibold text-gray-900 dark:text-white mb-4">
            {editingRecord ? 'Edit Record' : 'Add New Record'}
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Test Date</label>
              <input
                type="date"
                value={formData.test_date}
                onChange={(e) => setFormData({ ...formData, test_date: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Hatchery Name</label>
              <input
                type="text"
                value={formData.hatchery_name}
                onChange={(e) => setFormData({ ...formData, hatchery_name: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                placeholder="Enter hatchery name"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Breed Line</label>
              <input
                type="text"
                value={formData.breed_line}
                onChange={(e) => setFormData({ ...formData, breed_line: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                placeholder="Enter breed line"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Total Specimens</label>
              <input
                type="number"
                min="1"
                value={formData.total_specimens}
                onChange={(e) => setFormData({ ...formData, total_specimens: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                placeholder="Enter total specimens"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Survival 24 Hrs</label>
              <input
                type="number"
                min="0"
                value={formData.survival_24hrs}
                onChange={(e) => setFormData({ ...formData, survival_24hrs: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                placeholder="24 hour count"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Survival 48 Hrs</label>
              <input
                type="number"
                min="0"
                value={formData.survival_48hrs}
                onChange={(e) => setFormData({ ...formData, survival_48hrs: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                placeholder="48 hour count"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Survival 72 Hrs</label>
              <input
                type="number"
                min="0"
                value={formData.survival_72hrs}
                onChange={(e) => setFormData({ ...formData, survival_72hrs: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                placeholder="72 hour count"
                required
              />
            </div>
          </div>
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Notes</label>
            <textarea
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
              rows={3}
              placeholder="Optional notes"
            />
          </div>
          <button
            type="submit"
            className="bg-primary-600 text-white px-6 py-2 rounded-lg hover:bg-primary-700 transition-colors"
          >
            {editingRecord ? 'Update Record' : 'Save Record'}
          </button>
        </form>
      )}

      {records.length === 0 ? (
        <div className="text-center py-12 bg-gray-50 dark:bg-gray-700 rounded-lg">
          <p className="text-gray-600 dark:text-gray-300">No PL survival test records yet</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg">
            <thead className="bg-gray-100 dark:bg-gray-700">
              <tr>
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700 dark:text-gray-300 border-b border-r">Date</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700 dark:text-gray-300 border-b border-r">Hatchery Name</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700 dark:text-gray-300 border-b border-r">Breed Line</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700 dark:text-gray-300 border-b border-r">Total Specimens</th>
                <th colSpan={3} className="px-4 py-3 text-center text-sm font-semibold text-gray-700 dark:text-gray-300 border-b border-r">Survival Test</th>
                <th colSpan={3} className="px-4 py-3 text-center text-sm font-semibold text-gray-700 dark:text-gray-300 border-b border-r">Survival Test in %</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700 dark:text-gray-300 border-b border-r">Cumulative Survival</th>
                <th className="px-4 py-3 text-center text-sm font-semibold text-gray-700 dark:text-gray-300 border-b">Actions</th>
              </tr>
              <tr>
                <th className="border-b border-r"></th>
                <th className="border-b border-r"></th>
                <th className="border-b border-r"></th>
                <th className="border-b border-r"></th>
                <th className="px-4 py-2 text-center text-xs font-medium text-gray-600 dark:text-gray-300 border-b border-r">24 Hrs</th>
                <th className="px-4 py-2 text-center text-xs font-medium text-gray-600 dark:text-gray-300 border-b border-r">48 Hrs</th>
                <th className="px-4 py-2 text-center text-xs font-medium text-gray-600 dark:text-gray-300 border-b border-r">72 Hrs</th>
                <th className="px-4 py-2 text-center text-xs font-medium text-gray-600 dark:text-gray-300 border-b border-r">24 Hrs</th>
                <th className="px-4 py-2 text-center text-xs font-medium text-gray-600 dark:text-gray-300 border-b border-r">48 Hrs</th>
                <th className="px-4 py-2 text-center text-xs font-medium text-gray-600 dark:text-gray-300 border-b border-r">72 Hrs</th>
                <th className="border-b border-r"></th>
                <th className="border-b"></th>
              </tr>
            </thead>
            <tbody>
              {records.map((record) => (
                <tr key={record.id} className="hover:bg-gray-50 dark:hover:bg-gray-700 dark:bg-gray-700">
                  <td className="px-4 py-3 text-sm text-gray-900 dark:text-white border-b border-r">{new Date(record.test_date).toLocaleDateString('en-IN')}</td>
                  <td className="px-4 py-3 text-sm text-gray-900 dark:text-white border-b border-r">{record.hatchery_name || '-'}</td>
                  <td className="px-4 py-3 text-sm text-gray-900 dark:text-white border-b border-r">{record.breed_line || '-'}</td>
                  <td className="px-4 py-3 text-sm text-gray-900 dark:text-white border-b border-r text-center">{record.total_specimens?.toLocaleString() || '-'}</td>
                  <td className="px-4 py-3 text-sm text-gray-900 dark:text-white border-b border-r text-center">{record.survival_24hrs?.toLocaleString() || '-'}</td>
                  <td className="px-4 py-3 text-sm text-gray-900 dark:text-white border-b border-r text-center">{record.survival_48hrs?.toLocaleString() || '-'}</td>
                  <td className="px-4 py-3 text-sm text-gray-900 dark:text-white border-b border-r text-center">{record.survival_72hrs?.toLocaleString() || '-'}</td>
                  <td className="px-4 py-3 text-sm text-gray-900 dark:text-white border-b border-r text-center">{record.survival_24hrs_pct ? `${record.survival_24hrs_pct.toFixed(1)}%` : '-'}</td>
                  <td className="px-4 py-3 text-sm text-gray-900 dark:text-white border-b border-r text-center">{record.survival_48hrs_pct ? `${record.survival_48hrs_pct.toFixed(1)}%` : '-'}</td>
                  <td className="px-4 py-3 text-sm text-gray-900 dark:text-white border-b border-r text-center">{record.survival_72hrs_pct ? `${record.survival_72hrs_pct.toFixed(1)}%` : '-'}</td>
                  <td className="px-4 py-3 text-sm font-medium text-gray-900 dark:text-white border-b border-r text-center">{record.cumulative_survival ? `${record.cumulative_survival.toFixed(1)}%` : '-'}</td>
                  <td className="px-4 py-3 text-sm border-b text-center">
                    <div className="flex items-center justify-center space-x-2">
                      <button onClick={() => handleEdit(record)} className="text-primary-600 hover:text-primary-700">
                        <Edit className="w-4 h-4" />
                      </button>
                      <button onClick={() => handleDelete(record.id)} className="text-red-600 hover:text-red-700">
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
