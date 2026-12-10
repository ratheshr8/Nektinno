import { useState, useEffect } from 'react';
import { Plus, Calendar, Trash2, Edit2 } from 'lucide-react';
import { apiClient } from '../../lib/api-client';
import { useAuth } from '../../contexts/AuthContext';

interface Sampling {
  id: string;
  date_of_sampling: string;
  culture_days: number;
  initial_abw: number | null;
  final_abw: number | null;
  weight_gain: number | null;
  adg: number | null;
  biomass_estimation: number | null;
  survival_rate: number | null;
}

interface SamplingTabProps {
  pondId: string;
  onFormChange?: (hasChanges: boolean) => void;
  onFormSaved?: () => void;
}

export const SamplingTab = ({ pondId, onFormChange, onFormSaved }: SamplingTabProps) => {
  const { user } = useAuth();
  const [records, setRecords] = useState<Sampling[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [dateOfStocking, setDateOfStocking] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [initialFormData] = useState({
    date_of_sampling: new Date().toISOString().split('T')[0],
    culture_days: '',
    initial_abw: '',
    final_abw: '',
    biomass_estimation: '',
  });
  const [formData, setFormData] = useState({
    date_of_sampling: new Date().toISOString().split('T')[0],
    culture_days: '',
    initial_abw: '',
    final_abw: '',
    biomass_estimation: '',
  });

  useEffect(() => {
    loadRecords();
    loadDateOfStocking();
  }, [pondId]);

  useEffect(() => {
    if (dateOfStocking && formData.date_of_sampling) {
      const stockingDate = new Date(dateOfStocking);
      const samplingDate = new Date(formData.date_of_sampling);
      const diffTime = samplingDate.getTime() - stockingDate.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

      if (diffDays >= 0) {
        setFormData(prev => ({ ...prev, culture_days: diffDays.toString() }));
      }
    }
  }, [formData.date_of_sampling, dateOfStocking]);

  useEffect(() => {
    const hasChanges = showForm && (
      formData.date_of_sampling !== initialFormData.date_of_sampling ||
      formData.culture_days !== initialFormData.culture_days ||
      formData.initial_abw !== initialFormData.initial_abw ||
      formData.final_abw !== initialFormData.final_abw ||
      formData.biomass_estimation !== initialFormData.biomass_estimation
    );
    onFormChange?.(hasChanges);
  }, [formData, showForm]);

  const loadRecords = async () => {
    try {
      const data = await apiClient.sampling.listByPond(pondId);
      const sortedData = Array.isArray(data) ? data.sort((a: any, b: any) => 
        new Date(b.date_of_sampling).getTime() - new Date(a.date_of_sampling).getTime()
      ) : [];
      setRecords(sortedData);
    } catch (error) {
      console.error('Error loading records:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadDateOfStocking = async () => {
    try {
      const data = await apiClient.seedSelections.listByPond(pondId);
      const record = Array.isArray(data) && data.length > 0 ? data[0] : null;
      setDateOfStocking(record?.date_of_stocking || null);
    } catch (error) {
      console.error('Error loading date of stocking:', error);
    }
  };

  const calculateDerivedValues = () => {
    const initial = formData.initial_abw ? parseFloat(formData.initial_abw) : 0;
    const final = formData.final_abw ? parseFloat(formData.final_abw) : 0;
    const days = formData.culture_days ? parseInt(formData.culture_days) : 0;
    const biomass = formData.biomass_estimation ? parseFloat(formData.biomass_estimation) : 0;

    const weightGain = final - initial;
    const adg = days > 0 ? weightGain / days : 0;
    const survivalRate = final > 0 ? (biomass * 1000) / final : 0;

    return { weightGain, adg, survivalRate };
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const { weightGain, adg, survivalRate } = calculateDerivedValues();

      const recordData = {
        pond_id: pondId,
        date_of_sampling: formData.date_of_sampling,
        culture_days: parseInt(formData.culture_days),
        initial_abw: formData.initial_abw ? parseFloat(formData.initial_abw) : null,
        final_abw: formData.final_abw ? parseFloat(formData.final_abw) : null,
        weight_gain: weightGain || null,
        adg: adg || null,
        biomass_estimation: formData.biomass_estimation ? parseFloat(formData.biomass_estimation) : null,
        survival_rate: survivalRate || null,
        created_by: user?.id,
      };

      if (editingId) {
        await apiClient.sampling.update(editingId, recordData);
      } else {
        await apiClient.sampling.create(recordData);
      }

      setFormData({
        date_of_sampling: new Date().toISOString().split('T')[0],
        culture_days: '',
        initial_abw: '',
        final_abw: '',
        biomass_estimation: '',
      });
      setShowForm(false);
      setEditingId(null);
      onFormSaved?.();
      loadRecords();
    } catch (error) {
      console.error('Error saving record:', error);
    }
  };

  const handleEdit = (record: Sampling) => {
    setFormData({
      date_of_sampling: record.date_of_sampling,
      culture_days: record.culture_days.toString(),
      initial_abw: record.initial_abw?.toString() || '',
      final_abw: record.final_abw?.toString() || '',
      biomass_estimation: record.biomass_estimation?.toString() || '',
    });
    setEditingId(record.id);
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this record?')) return;
    try {
      await apiClient.sampling.delete(id);
      loadRecords();
    } catch (error) {
      console.error('Error deleting record:', error);
    }
  };

  const handleCancel = () => {
    setFormData({
      date_of_sampling: new Date().toISOString().split('T')[0],
      culture_days: '',
      initial_abw: '',
      final_abw: '',
      biomass_estimation: '',
    });
    setShowForm(false);
    setEditingId(null);
    onFormSaved?.();
  };

  const { weightGain, adg, survivalRate } = calculateDerivedValues();

  if (loading) return <div className="text-center py-8">Loading...</div>;

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Sampling Records</h3>
        {!showForm && (
          <button
            onClick={() => setShowForm(true)}
            className="flex items-center space-x-2 bg-primary-600 text-white px-4 py-2 rounded-lg hover:bg-primary-700 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Add Record</span>
          </button>
        )}
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="bg-gray-50 dark:bg-gray-700 p-6 rounded-lg mb-6">
          <div className="flex justify-between items-center mb-4">
            <h4 className="text-md font-semibold text-gray-900 dark:text-white">
              {editingId ? 'Edit Sampling Record' : 'Add Sampling Record'}
            </h4>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Date of Sampling</label>
              <input
                type="date"
                value={formData.date_of_sampling}
                onChange={(e) => setFormData({ ...formData, date_of_sampling: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Culture Days {!dateOfStocking && <span className="text-xs text-amber-600">(Set date of stocking first)</span>}
              </label>
              <input
                type="number"
                min="0"
                value={formData.culture_days}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-100 dark:bg-gray-700"
                disabled
                title={dateOfStocking ? 'Auto-calculated from Date of Stocking' : 'Please set Date of Stocking in Seed Selection tab first'}
              />

            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Initial ABW (grams)</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={formData.initial_abw}
                onChange={(e) => setFormData({ ...formData, initial_abw: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Final ABW (grams)</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={formData.final_abw}
                onChange={(e) => setFormData({ ...formData, final_abw: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Weight Gain (calculated)</label>
              <input
                type="text"
                value={weightGain ? `${weightGain.toFixed(2)}g` : '-'}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-100 dark:bg-gray-700"
                disabled
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">ADG (calculated)</label>
              <input
                type="text"
                value={adg ? `${adg.toFixed(3)}g/day` : '-'}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-100 dark:bg-gray-700"
                disabled
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Biomass Estimation (kg)</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={formData.biomass_estimation}
                onChange={(e) => setFormData({ ...formData, biomass_estimation: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                placeholder="Enter biomass in kg"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Survival Rate (calculated)</label>
              <input
                type="text"
                value={survivalRate ? `${survivalRate.toLocaleString(undefined, { maximumFractionDigits: 0 })}` : '-'}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-100 dark:bg-gray-700"
                disabled
              />
            </div>
          </div>
          <div className="flex space-x-3">
            <button
              type="submit"
              className="bg-primary-600 text-white px-6 py-2 rounded-lg hover:bg-primary-700 transition-colors"
            >
              {editingId ? 'Update Record' : 'Save Record'}
            </button>
            <button
              type="button"
              onClick={handleCancel}
              className="bg-gray-500 text-white px-6 py-2 rounded-lg hover:bg-gray-600 transition-colors"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {records.length === 0 ? (
        <div className="text-center py-12 bg-gray-50 dark:bg-gray-700 rounded-lg">
          <p className="text-gray-600 dark:text-gray-300">No sampling records yet</p>
        </div>
      ) : (
        <div className="space-y-4">
          {records.map((record) => (
            <div key={record.id} className="bg-white dark:bg-gray-800 p-5 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm">
              <div className="flex justify-between items-start mb-4">
                <div className="flex items-center space-x-2 text-gray-600 dark:text-gray-300">
                  <Calendar className="w-4 h-4" />
                  <span className="font-medium">{new Date(record.date_of_sampling).toLocaleDateString('en-IN')}</span>
                  <span className="text-gray-400">•</span>
                  <span className="font-medium text-primary-600">{record.culture_days} days</span>
                </div>
                <div className="flex space-x-2">
                  <button
                    onClick={() => handleEdit(record)}
                    className="text-blue-600 hover:text-blue-700"
                    title="Edit record"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(record.id)}
                    className="text-red-600 hover:text-red-700"
                    title="Delete record"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm mb-3">
                <div>
                  <span className="text-gray-600 dark:text-gray-300 block mb-1">Initial ABW:</span>
                  <span className="font-medium text-gray-900 dark:text-white">{record.initial_abw ? `${record.initial_abw}g` : 'N/A'}</span>
                </div>
                <div>
                  <span className="text-gray-600 dark:text-gray-300 block mb-1">Final ABW:</span>
                  <span className="font-medium text-gray-900 dark:text-white">{record.final_abw ? `${record.final_abw}g` : 'N/A'}</span>
                </div>
                <div>
                  <span className="text-gray-600 dark:text-gray-300 block mb-1">Weight Gain:</span>
                  <span className="font-medium text-green-600">{record.weight_gain ? `${record.weight_gain.toFixed(2)}g` : 'N/A'}</span>
                </div>
                <div>
                  <span className="text-gray-600 dark:text-gray-300 block mb-1">ADG:</span>
                  <span className="font-medium text-primary-600">{record.adg ? `${record.adg.toFixed(3)}g/day` : 'N/A'}</span>
                </div>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-2 gap-4 text-sm pt-3 border-t border-gray-200 dark:border-gray-700">
                <div>
                  <span className="text-gray-600 dark:text-gray-300 block mb-1">Biomass Estimation:</span>
                  <span className="font-medium text-gray-900 dark:text-white">{record.biomass_estimation ? `${record.biomass_estimation}kg` : 'N/A'}</span>
                </div>
                <div>
                  <span className="text-gray-600 dark:text-gray-300 block mb-1">Survival Rate (Population):</span>
                  <span className="font-medium text-gray-900 dark:text-white">{record.survival_rate ? `${record.survival_rate.toLocaleString(undefined, { maximumFractionDigits: 0 })}` : 'N/A'}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
