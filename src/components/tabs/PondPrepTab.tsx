import { useState, useEffect } from 'react';
import { Calendar, CreditCard as Edit2 } from 'lucide-react';
import { apiClient } from '../../lib/api-client';
import { useAuth } from '../../contexts/AuthContext';

interface PondPrep {
  id: string;
  prep_date: string;
  drying_days: number;
  liming_kg: number;
  tilling_done: boolean;
  notes: string;
  pond_measurement: number | null;
  pond_measurement_unit: string | null;
  organic_materials_sludge_removal: string;
  ploughing: string;
  soil_ph_test: number | null;
  ehp_test: string | null;
  soil_treatment: string;
  lime_application_kg: number | null;
  nano3_kg: number | null;
  water_pumping_date: string | null;
  created_at: string;
}

interface PondPrepTabProps {
  pondId: string;
  onUpdate?: () => void;
}

export const PondPrepTab = ({ pondId, onUpdate }: PondPrepTabProps) => {
  const { user } = useAuth();
  const [record, setRecord] = useState<PondPrep | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [formData, setFormData] = useState({
    prep_date: new Date().toISOString().split('T')[0],
    drying_days: 0,
    liming_kg: 0,
    tilling_done: false,
    notes: '',
    pond_measurement: '',
    pond_measurement_unit: 'hectare',
    organic_materials_sludge_removal: 'YTD',
    ploughing: 'YTD',
    soil_ph_test: '',
    ehp_test: 'Negative',
    soil_treatment: 'YTD',
    lime_application_kg: '',
    nano3_kg: '',
    water_pumping_date: '',
  });

  useEffect(() => {
    loadRecord();
  }, [pondId]);

  const loadRecord = async () => {
    try {
      const data = await apiClient.pondPrep.listByPond(pondId);
      const recordData = Array.isArray(data) && data.length > 0 ? data[0] : null;
      setRecord(recordData);

      if (recordData) {
        setFormData({
          prep_date: recordData.prep_date || new Date().toISOString().split('T')[0],
          drying_days: recordData.drying_days || 0,
          liming_kg: recordData.liming_kg || 0,
          tilling_done: recordData.tilling_done || false,
          notes: recordData.notes || '',
          pond_measurement: recordData.pond_measurement?.toString() || '',
          pond_measurement_unit: recordData.pond_measurement_unit || 'hectare',
          organic_materials_sludge_removal: recordData.organic_materials_sludge_removal || 'YTD',
          ploughing: recordData.ploughing || 'YTD',
          soil_ph_test: recordData.soil_ph_test?.toString() || '',
          ehp_test: recordData.ehp_test || 'Negative',
          soil_treatment: recordData.soil_treatment || 'YTD',
          lime_application_kg: recordData.lime_application_kg?.toString() || '',
          nano3_kg: recordData.nano3_kg?.toString() || '',
          water_pumping_date: recordData.water_pumping_date || '',
        });
      }
    } catch (error) {
      console.error('Error loading record:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const dataToSubmit = {
        pond_id: pondId,
        prep_date: formData.prep_date,
        drying_days: formData.drying_days,
        liming_kg: formData.liming_kg,
        tilling_done: formData.tilling_done,
        notes: formData.notes,
        pond_measurement: formData.pond_measurement ? parseFloat(formData.pond_measurement) : null,
        pond_measurement_unit: formData.pond_measurement_unit || null,
        organic_materials_sludge_removal: formData.organic_materials_sludge_removal,
        ploughing: formData.ploughing,
        soil_ph_test: formData.soil_ph_test ? parseFloat(formData.soil_ph_test) : null,
        ehp_test: formData.ehp_test || null,
        soil_treatment: formData.soil_treatment,
        lime_application_kg: formData.lime_application_kg ? parseFloat(formData.lime_application_kg) : null,
        nano3_kg: formData.nano3_kg ? parseFloat(formData.nano3_kg) : null,
        water_pumping_date: formData.water_pumping_date || null,
        created_by: user?.id,
      };

      if (record?.id) {
        await apiClient.pondPrep.update(record.id, dataToSubmit);
      } else {
        await apiClient.pondPrep.create(dataToSubmit);
      }

      setShowForm(false);
      loadRecord();
      if (onUpdate) {
        onUpdate();
      }
    } catch (error) {
      console.error('Error saving record:', error);
    }
  };

  const handleEdit = () => {
    setShowForm(true);
  };

  const handleCancel = () => {
    if (record) {
      setFormData({
        prep_date: record.prep_date || new Date().toISOString().split('T')[0],
        drying_days: record.drying_days || 0,
        liming_kg: record.liming_kg || 0,
        tilling_done: record.tilling_done || false,
        notes: record.notes || '',
        pond_measurement: record.pond_measurement?.toString() || '',
        pond_measurement_unit: record.pond_measurement_unit || 'hectare',
        organic_materials_sludge_removal: record.organic_materials_sludge_removal || 'YTD',
        ploughing: record.ploughing || 'YTD',
        soil_ph_test: record.soil_ph_test?.toString() || '',
        ehp_test: record.ehp_test || 'Negative',
        soil_treatment: record.soil_treatment || 'YTD',
        lime_application_kg: record.lime_application_kg?.toString() || '',
        nano3_kg: record.nano3_kg?.toString() || '',
        water_pumping_date: record.water_pumping_date || '',
      });
    }
    setShowForm(false);
  };

  if (loading) {
    return <div className="text-center py-8">Loading...</div>;
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Pond Preparation</h3>
        {!showForm && (
          <button
            onClick={() => setShowForm(true)}
            className="flex items-center space-x-2 bg-primary-900 text-white px-4 py-2 rounded-lg hover:bg-primary-800 transition-colors"
          >
            <Edit2 className="w-4 h-4" />
            <span>{record ? 'Edit Record' : 'Add Record'}</span>
          </button>
        )}
      </div>

      {showForm ? (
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
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Pond Measurement</label>
              <div className="flex space-x-2">
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={formData.pond_measurement}
                  onChange={(e) => setFormData({ ...formData, pond_measurement: e.target.value })}
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                  placeholder="Enter value"
                />
                <select
                  value={formData.pond_measurement_unit}
                  onChange={(e) => setFormData({ ...formData, pond_measurement_unit: e.target.value })}
                  className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                >
                  <option value="sq.meter">sq.meter</option>
                  <option value="hectare">hectare</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Organic materials and Sludge removal</label>
              <select
                value={formData.organic_materials_sludge_removal}
                onChange={(e) => setFormData({ ...formData, organic_materials_sludge_removal: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
              >
                <option value="YTD">YTD</option>
                <option value="Done">Done</option>
                <option value="Onhold">Onhold</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Ploughing</label>
              <select
                value={formData.ploughing}
                onChange={(e) => setFormData({ ...formData, ploughing: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
              >
                <option value="YTD">YTD</option>
                <option value="Done">Done</option>
                <option value="Onhold">Onhold</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Soil pH test</label>
              <input
                type="number"
                step="0.01"
                min="0"
                max="14"
                value={formData.soil_ph_test}
                onChange={(e) => setFormData({ ...formData, soil_ph_test: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                placeholder="Enter pH value (0-14)"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">EHP test</label>
              <select
                value={formData.ehp_test}
                onChange={(e) => setFormData({ ...formData, ehp_test: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
              >
                <option value="Negative">Negative</option>
                <option value="Positive">Positive</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Soil treatment</label>
              <select
                value={formData.soil_treatment}
                onChange={(e) => setFormData({ ...formData, soil_treatment: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
              >
                <option value="YTD">YTD</option>
                <option value="Done">Done</option>
                <option value="Onhold">Onhold</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Application of Lime based on pH (kg)</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={formData.lime_application_kg}
                onChange={(e) => setFormData({ ...formData, lime_application_kg: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                placeholder="Enter kilograms"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">NaNO3 5ppm (50 kg/hectare) (kg)</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={formData.nano3_kg}
                onChange={(e) => setFormData({ ...formData, nano3_kg: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                placeholder="Enter kilograms"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Water pumping (150 cm -170 cm)</label>
              <input
                type="date"
                value={formData.water_pumping_date}
                onChange={(e) => setFormData({ ...formData, water_pumping_date: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Drying Days</label>
              <input
                type="number"
                min="0"
                value={formData.drying_days}
                onChange={(e) => setFormData({ ...formData, drying_days: parseInt(e.target.value) })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Liming (kg)</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={formData.liming_kg}
                onChange={(e) => setFormData({ ...formData, liming_kg: parseFloat(e.target.value) })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
              />
            </div>

            <div className="flex items-center">
              <input
                type="checkbox"
                id="tilling"
                checked={formData.tilling_done}
                onChange={(e) => setFormData({ ...formData, tilling_done: e.target.checked })}
                className="w-4 h-4 text-primary-900 rounded focus:ring-2 focus:ring-primary-500"
              />
              <label htmlFor="tilling" className="ml-2 text-sm font-medium text-gray-700 dark:text-gray-300">
                Tilling Done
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
              className="bg-primary-900 text-white px-6 py-2 rounded-lg hover:bg-primary-800 transition-colors"
            >
              Save Record
            </button>
            <button
              type="button"
              onClick={handleCancel}
              className="bg-gray-300 text-gray-700 dark:text-gray-300 px-6 py-2 rounded-lg hover:bg-gray-400 transition-colors"
            >
              Cancel
            </button>
          </div>
        </form>
      ) : record ? (
        <div className="bg-gray-50 dark:bg-gray-700 p-6 rounded-lg border border-gray-200 dark:border-gray-700">
          <div className="flex items-center space-x-2 text-gray-600 dark:text-gray-300 mb-4">
            <Calendar className="w-4 h-4" />
            <span className="font-medium">{new Date(record.prep_date).toLocaleDateString('en-IN')}</span>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
            {record.pond_measurement && (
              <div>
                <span className="text-gray-600 dark:text-gray-300">Pond Measurement:</span>
                <span className="ml-2 font-medium">{record.pond_measurement} {record.pond_measurement_unit}</span>
              </div>
            )}
            <div>
              <span className="text-gray-600 dark:text-gray-300">Organic/Sludge Removal:</span>
              <span className="ml-2 font-medium">{record.organic_materials_sludge_removal}</span>
            </div>
            <div>
              <span className="text-gray-600 dark:text-gray-300">Ploughing:</span>
              <span className="ml-2 font-medium">{record.ploughing}</span>
            </div>
            {record.soil_ph_test && (
              <div>
                <span className="text-gray-600 dark:text-gray-300">Soil pH:</span>
                <span className="ml-2 font-medium">{record.soil_ph_test}</span>
              </div>
            )}
            {record.ehp_test && (
              <div>
                <span className="text-gray-600 dark:text-gray-300">EHP Test:</span>
                <span className="ml-2 font-medium">{record.ehp_test}</span>
              </div>
            )}
            <div>
              <span className="text-gray-600 dark:text-gray-300">Soil Treatment:</span>
              <span className="ml-2 font-medium">{record.soil_treatment}</span>
            </div>
            {record.lime_application_kg && (
              <div>
                <span className="text-gray-600 dark:text-gray-300">Lime Application:</span>
                <span className="ml-2 font-medium">{record.lime_application_kg} kg</span>
              </div>
            )}
            {record.nano3_kg && (
              <div>
                <span className="text-gray-600 dark:text-gray-300">NaNO3:</span>
                <span className="ml-2 font-medium">{record.nano3_kg} kg</span>
              </div>
            )}
            {record.water_pumping_date && (
              <div>
                <span className="text-gray-600 dark:text-gray-300">Water Pumping:</span>
                <span className="ml-2 font-medium">{new Date(record.water_pumping_date).toLocaleDateString('en-IN')}</span>
              </div>
            )}
            <div>
              <span className="text-gray-600 dark:text-gray-300">Drying Days:</span>
              <span className="ml-2 font-medium">{record.drying_days}</span>
            </div>
            <div>
              <span className="text-gray-600 dark:text-gray-300">Liming:</span>
              <span className="ml-2 font-medium">{record.liming_kg} kg</span>
            </div>
            <div>
              <span className="text-gray-600 dark:text-gray-300">Tilling:</span>
              <span className="ml-2 font-medium">{record.tilling_done ? 'Yes' : 'No'}</span>
            </div>
          </div>
          {record.notes && (
            <div className="mt-4 text-sm text-gray-700 dark:text-gray-300">
              <span className="font-medium">Notes:</span> {record.notes}
            </div>
          )}
        </div>
      ) : (
        <div className="text-center py-12 bg-gray-50 dark:bg-gray-700 rounded-lg">
          <p className="text-gray-600 dark:text-gray-300">No preparation record yet. Click "Add Record" to create one.</p>
        </div>
      )}
    </div>
  );
};
