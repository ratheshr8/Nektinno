import { useState, useEffect } from 'react';
import { CreditCard as Edit, Calendar } from 'lucide-react';
import { apiClient } from '../../lib/api-client';
import { useAuth } from '../../contexts/AuthContext';

interface WaterPrep {
  id: string;
  prep_date: string;
  water_pumping: string | null;
  water_test: string | null;
  aerator_capacity_hp: number | null;
  pond_capacity_tons: number | null;
  bleaching: string | null;
  mineralization: string | null;
  bloom_development: string | null;
  water_transparency_cm: number | null;
  water_prep_done: boolean;
  notes: string;
}

interface WaterPrepTabProps {
  pondId: string;
  onUpdate?: () => void;
}

export const WaterPrepTab = ({ pondId, onUpdate }: WaterPrepTabProps) => {
  const { user } = useAuth();
  const [record, setRecord] = useState<WaterPrep | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [formData, setFormData] = useState({
    prep_date: new Date().toISOString().split('T')[0],
    water_pumping: 'YTD',
    water_test: 'YTD',
    aerator_capacity_hp: '',
    pond_capacity_tons: '',
    bleaching: 'YTD',
    mineralization: 'YTD',
    bloom_development: 'Good',
    water_transparency_cm: '',
    water_prep_done: false,
    notes: '',
  });

  useEffect(() => {
    loadRecord();
  }, [pondId]);

  const loadRecord = async () => {
    try {
      const data = await apiClient.waterPrep.listByPond(pondId);
      const recordData = Array.isArray(data) && data.length > 0 ? data[0] : null;
      setRecord(recordData);
      if (!recordData) {
        setIsEditing(true);
      }
    } catch (error) {
      console.error('Error loading record:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = () => {
    if (record) {
      setFormData({
        prep_date: record.prep_date,
        water_pumping: record.water_pumping || 'YTD',
        water_test: record.water_test || 'YTD',
        aerator_capacity_hp: record.aerator_capacity_hp?.toString() || '',
        pond_capacity_tons: record.pond_capacity_tons?.toString() || '',
        bleaching: record.bleaching || 'YTD',
        mineralization: record.mineralization || 'YTD',
        bloom_development: record.bloom_development || 'Good',
        water_transparency_cm: record.water_transparency_cm?.toString() || '',
        water_prep_done: record.water_prep_done,
        notes: record.notes || '',
      });
    }
    setIsEditing(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const prepData = {
        pond_id: pondId,
        prep_date: formData.prep_date,
        water_pumping: formData.water_pumping || null,
        water_test: formData.water_test || null,
        aerator_capacity_hp: formData.aerator_capacity_hp ? parseFloat(formData.aerator_capacity_hp) : null,
        pond_capacity_tons: formData.pond_capacity_tons ? parseFloat(formData.pond_capacity_tons) : null,
        bleaching: formData.bleaching || null,
        mineralization: formData.mineralization || null,
        bloom_development: formData.bloom_development || null,
        water_transparency_cm: formData.water_transparency_cm ? parseFloat(formData.water_transparency_cm) : null,
        water_prep_done: formData.water_prep_done,
        notes: formData.notes,
        created_by: user?.id,
      };

      if (record?.id) {
        await apiClient.waterPrep.update(record.id, prepData);
      } else {
        await apiClient.waterPrep.create(prepData);
      }

      setIsEditing(false);
      loadRecord();
      if (onUpdate) {
        onUpdate();
      }
    } catch (error) {
      console.error('Error saving record:', error);
    }
  };

  const handleCancel = () => {
    if (!record) {
      setFormData({
        prep_date: new Date().toISOString().split('T')[0],
        water_pumping: 'YTD',
        water_test: 'YTD',
        aerator_capacity_hp: '',
        pond_capacity_tons: '',
        bleaching: 'YTD',
        mineralization: 'YTD',
        bloom_development: 'Good',
        water_transparency_cm: '',
        water_prep_done: false,
        notes: '',
      });
    }
    setIsEditing(false);
  };

  if (loading) return <div className="text-center py-8">Loading...</div>;

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Water Preparation Record</h3>
        {record && !isEditing && (
          <button
            onClick={handleEdit}
            className="flex items-center space-x-2 bg-primary-600 text-white px-4 py-2 rounded-lg hover:bg-primary-700 transition-colors"
          >
            <Edit className="w-4 h-4" />
            <span>Edit</span>
          </button>
        )}
      </div>

      {isEditing && (
        <form onSubmit={handleSubmit} className="bg-gray-50 dark:bg-gray-700 p-6 rounded-lg mb-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Prep Date</label>
              <input
                type="date"
                value={formData.prep_date}
                onChange={(e) => setFormData({ ...formData, prep_date: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Water Pumping</label>
              <select
                value={formData.water_pumping}
                onChange={(e) => setFormData({ ...formData, water_pumping: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
              >
                <option value="YTD">YTD</option>
                <option value="Done">Done</option>
                <option value="Onhold">Onhold</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Water Test</label>
              <select
                value={formData.water_test}
                onChange={(e) => setFormData({ ...formData, water_test: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
              >
                <option value="YTD">YTD</option>
                <option value="Done">Done</option>
                <option value="Onhold">Onhold</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Aerator Capacity (HP)</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={formData.aerator_capacity_hp}
                onChange={(e) => setFormData({ ...formData, aerator_capacity_hp: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                placeholder="Enter horsepower"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Pond Capacity (Tons)</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={formData.pond_capacity_tons}
                onChange={(e) => setFormData({ ...formData, pond_capacity_tons: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                placeholder="Enter tons"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Bleaching</label>
              <select
                value={formData.bleaching}
                onChange={(e) => setFormData({ ...formData, bleaching: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
              >
                <option value="YTD">YTD</option>
                <option value="Done">Done</option>
                <option value="Onhold">Onhold</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Mineralization based on water quality</label>
              <select
                value={formData.mineralization}
                onChange={(e) => setFormData({ ...formData, mineralization: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
              >
                <option value="YTD">YTD</option>
                <option value="Done">Done</option>
                <option value="Onhold">Onhold</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Bloom Development</label>
              <select
                value={formData.bloom_development}
                onChange={(e) => setFormData({ ...formData, bloom_development: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
              >
                <option value="Poor">Poor</option>
                <option value="Good">Good</option>
                <option value="Optimum">Optimum</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Water Transparency (cm)</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={formData.water_transparency_cm}
                onChange={(e) => setFormData({ ...formData, water_transparency_cm: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                placeholder="Enter centimeters"
              />
            </div>
            <div className="flex items-center">
              <input
                type="checkbox"
                id="water_prep_done"
                checked={formData.water_prep_done}
                onChange={(e) => setFormData({ ...formData, water_prep_done: e.target.checked })}
                className="w-4 h-4 text-primary-600 rounded focus:ring-2 focus:ring-primary-500"
              />
              <label htmlFor="water_prep_done" className="ml-2 text-sm font-medium text-gray-700 dark:text-gray-300">
                Water Prep Done
              </label>
            </div>
          </div>
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Notes</label>
            <textarea
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
              rows={3}
            />

          </div>
          <div className="flex space-x-3">
            <button
              type="submit"
              className="bg-primary-600 text-white px-6 py-2 rounded-lg hover:bg-primary-700 transition-colors"
            >
              {record ? 'Update Record' : 'Save Record'}
            </button>
            {record && (
              <button
                type="button"
                onClick={handleCancel}
                className="bg-gray-300 text-gray-700 dark:text-gray-300 px-6 py-2 rounded-lg hover:bg-gray-400 transition-colors"
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      )}

      {!isEditing && record && (
        <div className="bg-gray-50 dark:bg-gray-700 p-6 rounded-lg border border-gray-200 dark:border-gray-700">
          <div className="flex items-center space-x-2 text-gray-600 dark:text-gray-300 mb-4">
            <Calendar className="w-4 h-4" />
            <span className="font-medium">{new Date(record.prep_date).toLocaleDateString('en-IN')}</span>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
            {record.water_pumping && (
              <div>
                <span className="text-gray-600 dark:text-gray-300">Water Pumping:</span>
                <span className="ml-2 font-medium">{record.water_pumping}</span>
              </div>
            )}
            {record.water_test && (
              <div>
                <span className="text-gray-600 dark:text-gray-300">Water Test:</span>
                <span className="ml-2 font-medium">{record.water_test}</span>
              </div>
            )}
            {record.aerator_capacity_hp !== null && (
              <div>
                <span className="text-gray-600 dark:text-gray-300">Aerator Capacity:</span>
                <span className="ml-2 font-medium">{record.aerator_capacity_hp} HP</span>
              </div>
            )}
            {record.pond_capacity_tons !== null && (
              <div>
                <span className="text-gray-600 dark:text-gray-300">Pond Capacity:</span>
                <span className="ml-2 font-medium">{record.pond_capacity_tons} Tons</span>
              </div>
            )}
            {record.bleaching && (
              <div>
                <span className="text-gray-600 dark:text-gray-300">Bleaching:</span>
                <span className="ml-2 font-medium">{record.bleaching}</span>
              </div>
            )}
            {record.mineralization && (
              <div>
                <span className="text-gray-600 dark:text-gray-300">Mineralization:</span>
                <span className="ml-2 font-medium">{record.mineralization}</span>
              </div>
            )}
            {record.bloom_development && (
              <div>
                <span className="text-gray-600 dark:text-gray-300">Bloom Development:</span>
                <span className="ml-2 font-medium">{record.bloom_development}</span>
              </div>
            )}
            {record.water_transparency_cm !== null && (
              <div>
                <span className="text-gray-600 dark:text-gray-300">Water Transparency:</span>
                <span className="ml-2 font-medium">{record.water_transparency_cm} cm</span>
              </div>
            )}
            <div>
              <span className="text-gray-600 dark:text-gray-300">Water Prep Done:</span>
              <span className="ml-2 font-medium">{record.water_prep_done ? 'Yes' : 'No'}</span>
            </div>
          </div>
          {record.notes && (
            <div className="mt-4 text-sm text-gray-700 dark:text-gray-300">
              <span className="font-medium">Notes:</span> {record.notes}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
