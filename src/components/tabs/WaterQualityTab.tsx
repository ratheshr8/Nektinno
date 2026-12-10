import { useState, useEffect } from 'react';
import { Plus, Edit2, Save, X, Trash2 } from 'lucide-react';
import { apiClient } from '../../lib/api-client';
import { useAuth } from '../../contexts/AuthContext';

interface WaterQuality {
  id: string;
  test_date: string;
  doc: number | null;
  temperature_c: number | null;
  ph: number | null;
  salinity_ppt: number | null;
  dissolved_oxygen: number | null;
  ammonia: number | null;
  notes: string;
}

interface WaterQualityTabProps {
  pondId: string;
  onFormChange?: (hasChanges: boolean) => void;
  onFormSaved?: () => void;
}

export const WaterQualityTab = ({ pondId, onFormChange, onFormSaved }: WaterQualityTabProps) => {
  const { user } = useAuth();
  const [records, setRecords] = useState<WaterQuality[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editData, setEditData] = useState<Partial<WaterQuality>>({});
  const [dateOfStocking, setDateOfStocking] = useState<string | null>(null);
  const [initialFormData] = useState({
    test_date: new Date().toISOString(),
    doc: 0,
    temperature_c: '',
    ph: '',
    salinity_ppt: '',
    dissolved_oxygen: '',
    ammonia: '',
    notes: '',
  });
  const [formData, setFormData] = useState({
    test_date: new Date().toISOString(),
    doc: 0,
    temperature_c: '',
    ph: '',
    salinity_ppt: '',
    dissolved_oxygen: '',
    ammonia: '',
    notes: '',
  });

  useEffect(() => {
    loadDateOfStocking();
    loadRecords();
  }, [pondId]);

  useEffect(() => {
    const hasChanges = showForm && (
      formData.test_date !== initialFormData.test_date ||
      formData.doc !== initialFormData.doc ||
      formData.temperature_c !== initialFormData.temperature_c ||
      formData.ph !== initialFormData.ph ||
      formData.salinity_ppt !== initialFormData.salinity_ppt ||
      formData.dissolved_oxygen !== initialFormData.dissolved_oxygen ||
      formData.ammonia !== initialFormData.ammonia ||
      formData.notes !== initialFormData.notes
    );
    onFormChange?.(hasChanges || editingId !== null);
  }, [formData, showForm, editingId]);

  useEffect(() => {
    if (showForm && dateOfStocking) {
      const calculatedDOC = calculateDOC(formData.test_date);
      if (calculatedDOC !== formData.doc) {
        setFormData(prev => ({ ...prev, doc: calculatedDOC }));
      }
    }
  }, [showForm, dateOfStocking]);

  const loadDateOfStocking = async () => {
    try {
      const data = await apiClient.seedSelections.listByPond(pondId);
      if (data && data.length > 0 && data[0].date_of_stocking) {
        setDateOfStocking(data[0].date_of_stocking);
      }
    } catch (error) {
      console.error('Error loading date of stocking:', error);
    }
  };

  const calculateDOC = (testDate: string): number => {
    if (!dateOfStocking) return 0;
    const stockDate = new Date(dateOfStocking);
    const currentDate = new Date(testDate);
    const diffTime = currentDate.getTime() - stockDate.getTime();
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    return diffDays >= 0 ? diffDays : 0;
  };

  const loadRecords = async () => {
    try {
      const data = await apiClient.waterQuality.listByPond(pondId);
      setRecords(data || []);
    } catch (error) {
      console.error('Error loading records:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiClient.waterQuality.create({
        pond_id: pondId,
        test_date: formData.test_date,
        doc: formData.doc,
        temperature_c: formData.temperature_c ? parseFloat(formData.temperature_c) : null,
        ph: formData.ph ? parseFloat(formData.ph) : null,
        salinity_ppt: formData.salinity_ppt ? parseFloat(formData.salinity_ppt) : null,
        dissolved_oxygen: formData.dissolved_oxygen ? parseFloat(formData.dissolved_oxygen) : null,
        ammonia: formData.ammonia ? parseFloat(formData.ammonia) : null,
        notes: formData.notes,
        created_by: user?.id,
      });
      setFormData({
        test_date: new Date().toISOString(),
        doc: 0,
        temperature_c: '',
        ph: '',
        salinity_ppt: '',
        dissolved_oxygen: '',
        ammonia: '',
        notes: '',
      });
      setShowForm(false);
      onFormSaved?.();
      loadRecords();
    } catch (error) {
      console.error('Error adding record:', error);
    }
  };

  const handleEdit = (record: WaterQuality) => {
    setEditingId(record.id);
    setEditData({ ...record });
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditData({});
    onFormSaved?.();
  };

  const handleSaveEdit = async () => {
    if (!editingId) return;
    try {
      await apiClient.waterQuality.update(editingId, {
        test_date: editData.test_date,
        doc: editData.doc,
        temperature_c: editData.temperature_c,
        ph: editData.ph,
        salinity_ppt: editData.salinity_ppt,
        dissolved_oxygen: editData.dissolved_oxygen,
        ammonia: editData.ammonia,
        notes: editData.notes,
      });
      setEditingId(null);
      setEditData({});
      onFormSaved?.();
      loadRecords();
    } catch (error) {
      console.error('Error updating record:', error);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this record?')) return;
    try {
      await apiClient.waterQuality.delete(id);
      loadRecords();
    } catch (error) {
      console.error('Error deleting record:', error);
    }
  };

  if (loading) return <div className="text-center py-8">Loading...</div>;

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Water Quality Test Records</h3>
        <button
          onClick={() => {
            if (showForm) {
              setFormData({
                test_date: new Date().toISOString(),
                doc: 0,
                temperature_c: '',
                ph: '',
                salinity_ppt: '',
                dissolved_oxygen: '',
                ammonia: '',
                notes: '',
              });
              onFormSaved?.();
            }
            setShowForm(!showForm);
          }}
          className="flex items-center space-x-2 bg-primary-600 text-white px-4 py-2 rounded-lg hover:bg-primary-700 transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>{showForm ? 'Cancel' : 'Add Test'}</span>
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
        <form onSubmit={handleSubmit} className="bg-gray-50 dark:bg-gray-700 p-6 rounded-lg mb-6 border border-gray-200 dark:border-gray-700">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Test Date & Time</label>
              <input
                type="datetime-local"
                value={formData.test_date.slice(0, 16)}
                onChange={(e) => {
                  const newDate = e.target.value;
                  const calculatedDOC = calculateDOC(newDate);
                  setFormData({ ...formData, test_date: newDate, doc: calculatedDOC });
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
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Temperature (°C)</label>
              <input
                type="number"
                step="0.1"
                value={formData.temperature_c}
                onChange={(e) => setFormData({ ...formData, temperature_c: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">pH</label>
              <input
                type="number"
                step="0.1"
                min="0"
                max="14"
                value={formData.ph}
                onChange={(e) => setFormData({ ...formData, ph: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Salinity (ppt)</label>
              <input
                type="number"
                step="0.1"
                value={formData.salinity_ppt}
                onChange={(e) => setFormData({ ...formData, salinity_ppt: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Dissolved Oxygen (mg/L)</label>
              <input
                type="number"
                step="0.1"
                value={formData.dissolved_oxygen}
                onChange={(e) => setFormData({ ...formData, dissolved_oxygen: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Ammonia (mg/L)</label>
              <input
                type="number"
                step="0.01"
                value={formData.ammonia}
                onChange={(e) => setFormData({ ...formData, ammonia: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
              />
            </div>
          </div>
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Notes</label>
            <textarea
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
              rows={2}
            />

          </div>
          <button
            type="submit"
            className="bg-primary-600 text-white px-6 py-2 rounded-lg hover:bg-primary-700 transition-colors"
          >
            Save Test
          </button>
        </form>
      )}

      {records.length === 0 ? (
        <div className="text-center py-12 bg-gray-50 dark:bg-gray-700 rounded-lg">
          <p className="text-gray-600 dark:text-gray-300">No water quality tests yet</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg">
            <thead className="bg-gray-50 dark:bg-gray-700">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-700 dark:text-gray-300 uppercase tracking-wider">Date & Time</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-700 dark:text-gray-300 uppercase tracking-wider">DOC</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-700 dark:text-gray-300 uppercase tracking-wider">Temp (°C)</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-700 dark:text-gray-300 uppercase tracking-wider">pH</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-700 dark:text-gray-300 uppercase tracking-wider">Salinity (ppt)</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-700 dark:text-gray-300 uppercase tracking-wider">DO (mg/L)</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-700 dark:text-gray-300 uppercase tracking-wider">Ammonia (mg/L)</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-700 dark:text-gray-300 uppercase tracking-wider">Notes</th>
                <th className="px-4 py-3 text-center text-xs font-medium text-gray-700 dark:text-gray-300 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {records.map((record) => (
                <tr key={record.id} className="hover:bg-gray-50 dark:hover:bg-gray-700 dark:bg-gray-700">
                  {editingId === record.id ? (
                    <>
                      <td className="px-4 py-3">
                        <input
                          type="datetime-local"
                          value={editData.test_date?.slice(0, 16) || ''}
                          onChange={(e) => {
                            const newDate = e.target.value;
                            const calculatedDOC = calculateDOC(newDate);
                            setEditData({ ...editData, test_date: newDate, doc: calculatedDOC });
                          }}
                          className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                        />
                      </td>
                      <td className="px-4 py-3">
                        <input
                          type="number"
                          value={editData.doc ?? 0}
                          className="w-16 px-2 py-1 border border-gray-300 rounded text-sm bg-gray-100 dark:bg-gray-600"
                          readOnly
                        />
                      </td>
                      <td className="px-4 py-3">
                        <input
                          type="number"
                          step="0.1"
                          value={editData.temperature_c ?? ''}
                          onChange={(e) => setEditData({ ...editData, temperature_c: e.target.value ? parseFloat(e.target.value) : null })}
                          className="w-20 px-2 py-1 border border-gray-300 rounded text-sm"
                        />
                      </td>
                      <td className="px-4 py-3">
                        <input
                          type="number"
                          step="0.1"
                          min="0"
                          max="14"
                          value={editData.ph ?? ''}
                          onChange={(e) => setEditData({ ...editData, ph: e.target.value ? parseFloat(e.target.value) : null })}
                          className="w-16 px-2 py-1 border border-gray-300 rounded text-sm"
                        />
                      </td>
                      <td className="px-4 py-3">
                        <input
                          type="number"
                          step="0.1"
                          value={editData.salinity_ppt ?? ''}
                          onChange={(e) => setEditData({ ...editData, salinity_ppt: e.target.value ? parseFloat(e.target.value) : null })}
                          className="w-20 px-2 py-1 border border-gray-300 rounded text-sm"
                        />
                      </td>
                      <td className="px-4 py-3">
                        <input
                          type="number"
                          step="0.1"
                          value={editData.dissolved_oxygen ?? ''}
                          onChange={(e) => setEditData({ ...editData, dissolved_oxygen: e.target.value ? parseFloat(e.target.value) : null })}
                          className="w-20 px-2 py-1 border border-gray-300 rounded text-sm"
                        />
                      </td>
                      <td className="px-4 py-3">
                        <input
                          type="number"
                          step="0.01"
                          value={editData.ammonia ?? ''}
                          onChange={(e) => setEditData({ ...editData, ammonia: e.target.value ? parseFloat(e.target.value) : null })}
                          className="w-20 px-2 py-1 border border-gray-300 rounded text-sm"
                        />
                      </td>
                      <td className="px-4 py-3">
                        <input
                          type="text"
                          value={editData.notes || ''}
                          onChange={(e) => setEditData({ ...editData, notes: e.target.value })}
                          className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                        />
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-center space-x-2">
                          <button
                            onClick={handleSaveEdit}
                            className="text-green-600 hover:text-green-700"
                            title="Save"
                          >
                            <Save className="w-4 h-4" />
                          </button>
                          <button
                            onClick={handleCancelEdit}
                            className="text-gray-600 dark:text-gray-300 hover:text-gray-700 dark:text-gray-300"
                            title="Cancel"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </>
                  ) : (
                    <>
                      <td className="px-4 py-3 text-sm text-gray-900 dark:text-white">
                        {new Date(record.test_date).toLocaleString()}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-900 dark:text-white">
                        {record.doc ?? '-'}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-900 dark:text-white">
                        {record.temperature_c ?? '-'}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-900 dark:text-white">
                        {record.ph ?? '-'}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-900 dark:text-white">
                        {record.salinity_ppt ?? '-'}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-900 dark:text-white">
                        {record.dissolved_oxygen ?? '-'}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-900 dark:text-white">
                        {record.ammonia ?? '-'}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-900 dark:text-white">
                        {record.notes || '-'}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-center space-x-2">
                          <button
                            onClick={() => handleEdit(record)}
                            className="text-primary-600 hover:text-primary-700"
                            title="Edit"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(record.id)}
                            className="text-red-600 hover:text-red-700"
                            title="Delete"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
