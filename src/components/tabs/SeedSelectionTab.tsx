import { useState, useEffect } from 'react';
import { Edit } from 'lucide-react';
import { apiClient } from '../../lib/api-client';
import { useAuth } from '../../contexts/AuthContext';

interface SeedSelection {
  id: string;
  pl_breed: string | null;
  physical_test: string | null;
  survival_test: number | null;
  wssv: string | null;
  ehp: string | null;
  vibrio: string | null;
  ihhnv: string | null;
  morphology_test: string | null;
  hatchery_name: string | null;
  stocking_density: number | null;
  total_pl_stocked: number | null;
  status: string | null;
  date_of_stocking: string | null;
}

type TestResult = 'Poor' | 'Normal' | 'Good' | 'Excellent';
type PCRResult = 'Positive' | 'Negative';
type Status = 'YTD' | 'Done' | 'Onhold';

interface SeedSelectionTabProps {
  pondId: string;
  onFormChange?: (hasChanges: boolean) => void;
  onFormSaved?: () => void;
}

export const SeedSelectionTab = ({ pondId, onFormChange, onFormSaved }: SeedSelectionTabProps) => {
  const { user } = useAuth();
  const [record, setRecord] = useState<SeedSelection | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [formData, setFormData] = useState({
    pl_breed: '',
    physical_test: 'Normal' as TestResult,
    survival_test: '',
    wssv: 'Negative' as PCRResult,
    ehp: 'Negative' as PCRResult,
    vibrio: 'Negative' as PCRResult,
    ihhnv: 'Negative' as PCRResult,
    morphology_test: 'Normal' as TestResult,
    hatchery_name: '',
    stocking_density: '',
    total_pl_stocked: '',
    status: 'YTD' as Status,
    date_of_stocking: '',
  });
  const [initialFormData, setInitialFormData] = useState(formData);

  useEffect(() => {
    loadRecord();
  }, [pondId]);

  useEffect(() => {
    if (!isEditing) {
      onFormChange?.(false);
      return;
    }

    const hasChanges = JSON.stringify(formData) !== JSON.stringify(initialFormData);
    onFormChange?.(hasChanges);
  }, [formData, initialFormData, isEditing, onFormChange]);

  const loadRecord = async () => {
    try {
      const data = await apiClient.seedSelections.listByPond(pondId);
      const records = Array.isArray(data) ? data : [];
      const recordData = records[0] || null;

      if (recordData) {
        setRecord(recordData);
        const loadedData = {
          pl_breed: recordData.pl_breed || '',
          physical_test: (recordData.physical_test as TestResult) || 'Normal',
          survival_test: recordData.survival_test?.toString() || '',
          wssv: (recordData.wssv as PCRResult) || 'Negative',
          ehp: (recordData.ehp as PCRResult) || 'Negative',
          vibrio: (recordData.vibrio as PCRResult) || 'Negative',
          ihhnv: (recordData.ihhnv as PCRResult) || 'Negative',
          morphology_test: (recordData.morphology_test as TestResult) || 'Normal',
          hatchery_name: recordData.hatchery_name || '',
          stocking_density: recordData.stocking_density?.toString() || '',
          total_pl_stocked: recordData.total_pl_stocked?.toString() || '',
          status: (recordData.status as Status) || 'YTD',
          date_of_stocking: recordData.date_of_stocking || '',
        };
        setFormData(loadedData);
        setInitialFormData(loadedData);
      } else {
        setRecord(null);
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
      const dataToSave = {
        pl_breed: formData.pl_breed || null,
        physical_test: formData.physical_test,
        survival_test: formData.survival_test ? parseFloat(formData.survival_test) : null,
        wssv: formData.wssv,
        ehp: formData.ehp,
        vibrio: formData.vibrio,
        ihhnv: formData.ihhnv,
        morphology_test: formData.morphology_test,
        hatchery_name: formData.hatchery_name || null,
        stocking_density: formData.stocking_density ? parseFloat(formData.stocking_density) : null,
        total_pl_stocked: formData.total_pl_stocked ? parseFloat(formData.total_pl_stocked) : null,
        status: formData.status,
        date_of_stocking: formData.date_of_stocking || null,
      };

      let error;
      if (record?.id) {
        await apiClient.seedSelections.update(record.id, dataToSave);
      } else {
        await apiClient.seedSelections.create({
          ...dataToSave,
          pond_id: pondId,
          created_by: user?.id,
        });
      }

      setIsEditing(false);
      onFormSaved?.();
      loadRecord();
    } catch (error) {
      console.error('Error saving record:', error);
    }
  };

  const handleEdit = () => {
    if (record) {
      const editData = {
        pl_breed: record.pl_breed || '',
        physical_test: (record.physical_test as TestResult) || 'Normal',
        survival_test: record.survival_test?.toString() || '',
        wssv: (record.wssv as PCRResult) || 'Negative',
        ehp: (record.ehp as PCRResult) || 'Negative',
        vibrio: (record.vibrio as PCRResult) || 'Negative',
        ihhnv: (record.ihhnv as PCRResult) || 'Negative',
        morphology_test: (record.morphology_test as TestResult) || 'Normal',
        hatchery_name: record.hatchery_name || '',
        stocking_density: record.stocking_density?.toString() || '',
        total_pl_stocked: record.total_pl_stocked?.toString() || '',
        status: (record.status as Status) || 'YTD',
        date_of_stocking: record.date_of_stocking || '',
      };
      setFormData(editData);
      setInitialFormData(editData);
    }
    setIsEditing(true);
  };

  const handleCreateNew = () => {
    const newData = {
      pl_breed: '',
      physical_test: 'Normal' as TestResult,
      survival_test: '',
      wssv: 'Negative' as PCRResult,
      ehp: 'Negative' as PCRResult,
      vibrio: 'Negative' as PCRResult,
      ihhnv: 'Negative' as PCRResult,
      morphology_test: 'Normal' as TestResult,
      hatchery_name: '',
      stocking_density: '',
      total_pl_stocked: '',
      status: 'YTD' as Status,
      date_of_stocking: '',
    };
    setFormData(newData);
    setInitialFormData(newData);
    setIsEditing(true);
  };

  const handleCancel = () => {
    if (record) {
      const resetData = {
        pl_breed: record.pl_breed || '',
        physical_test: (record.physical_test as TestResult) || 'Normal',
        survival_test: record.survival_test?.toString() || '',
        wssv: (record.wssv as PCRResult) || 'Negative',
        ehp: (record.ehp as PCRResult) || 'Negative',
        vibrio: (record.vibrio as PCRResult) || 'Negative',
        ihhnv: (record.ihhnv as PCRResult) || 'Negative',
        morphology_test: (record.morphology_test as TestResult) || 'Normal',
        hatchery_name: record.hatchery_name || '',
        stocking_density: record.stocking_density?.toString() || '',
        total_pl_stocked: record.total_pl_stocked?.toString() || '',
        status: (record.status as Status) || 'YTD',
        date_of_stocking: record.date_of_stocking || '',
      };
      setFormData(resetData);
      setInitialFormData(resetData);
    } else {
      const defaultData = {
        pl_breed: '',
        physical_test: 'Normal' as TestResult,
        survival_test: '',
        wssv: 'Negative' as PCRResult,
        ehp: 'Negative' as PCRResult,
        vibrio: 'Negative' as PCRResult,
        ihhnv: 'Negative' as PCRResult,
        morphology_test: 'Normal' as TestResult,
        hatchery_name: '',
        stocking_density: '',
        total_pl_stocked: '',
        status: 'YTD' as Status,
        date_of_stocking: '',
      };
      setFormData(defaultData);
      setInitialFormData(defaultData);
    }
    setIsEditing(false);
    onFormSaved?.();
  };

  if (loading) return <div className="text-center py-8">Loading...</div>;

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Seed Selection</h3>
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

      {!record && !isEditing ? (
        <div className="text-center py-12 bg-gray-50 dark:bg-gray-700 rounded-lg">
          <p className="text-gray-600 dark:text-gray-300 mb-4">No seed selection record yet</p>
          <button
            onClick={handleCreateNew}
            className="bg-primary-600 text-white px-6 py-2 rounded-lg hover:bg-primary-700 transition-colors"
          >
            Create Record
          </button>
        </div>
      ) : isEditing ? (
        <form onSubmit={handleSubmit} className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">PL Breed</label>
              <input
                type="text"
                value={formData.pl_breed}
                onChange={(e) => setFormData({ ...formData, pl_breed: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                placeholder="Enter PL breed"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Physical Test</label>
              <select
                value={formData.physical_test}
                onChange={(e) => setFormData({ ...formData, physical_test: e.target.value as TestResult })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
              >
                <option value="Poor">Poor</option>
                <option value="Normal">Normal</option>
                <option value="Good">Good</option>
                <option value="Excellent">Excellent</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Survival Test (%)</label>
              <input
                type="number"
                min="0"
                max="100"
                step="0.1"
                value={formData.survival_test}
                onChange={(e) => setFormData({ ...formData, survival_test: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                placeholder="Enter percentage"
              />
            </div>
          </div>

          <div className="mb-6">
            <h4 className="text-md font-semibold text-gray-900 dark:text-white mb-4 pb-2 border-b border-gray-200 dark:border-gray-700">PCR Test</h4>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">WSSV</label>
                <select
                  value={formData.wssv}
                  onChange={(e) => setFormData({ ...formData, wssv: e.target.value as PCRResult })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                >
                  <option value="Negative">Negative</option>
                  <option value="Positive">Positive</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">EHP</label>
                <select
                  value={formData.ehp}
                  onChange={(e) => setFormData({ ...formData, ehp: e.target.value as PCRResult })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                >
                  <option value="Negative">Negative</option>
                  <option value="Positive">Positive</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Vibrio</label>
                <select
                  value={formData.vibrio}
                  onChange={(e) => setFormData({ ...formData, vibrio: e.target.value as PCRResult })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                >
                  <option value="Negative">Negative</option>
                  <option value="Positive">Positive</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">IHHNV</label>
                <select
                  value={formData.ihhnv}
                  onChange={(e) => setFormData({ ...formData, ihhnv: e.target.value as PCRResult })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                >
                  <option value="Negative">Negative</option>
                  <option value="Positive">Positive</option>
                </select>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Morphology Test</label>
              <select
                value={formData.morphology_test}
                onChange={(e) => setFormData({ ...formData, morphology_test: e.target.value as TestResult })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
              >
                <option value="Poor">Poor</option>
                <option value="Normal">Normal</option>
                <option value="Good">Good</option>
                <option value="Excellent">Excellent</option>
              </select>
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
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Date of Stocking</label>
              <input
                type="date"
                value={formData.date_of_stocking}
                onChange={(e) => setFormData({ ...formData, date_of_stocking: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Status</label>
              <select
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value as Status })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
              >
                <option value="YTD">YTD</option>
                <option value="Done">Done</option>
                <option value="Onhold">Onhold</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Stocking Density (per cubic meter)
              </label>
              <input
                type="number"
                min="50"
                max="500"
                step="1"
                value={formData.stocking_density}
                onChange={(e) => setFormData({ ...formData, stocking_density: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                placeholder="50-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Total PL Stocked (lakhs)
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={formData.total_pl_stocked}
                onChange={(e) => setFormData({ ...formData, total_pl_stocked: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                placeholder="Enter in lakhs"
              />
            </div>
          </div>

          <div className="flex space-x-3">
            <button
              type="submit"
              className="bg-primary-600 text-white px-6 py-2 rounded-lg hover:bg-primary-700 transition-colors"
            >
              {record ? 'Update' : 'Save'}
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
      ) : (
        record && (
          <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
              <div>
                <span className="text-sm text-gray-600 dark:text-gray-300">PL Breed:</span>
                <p className="font-medium text-gray-900 dark:text-white">{record.pl_breed || '-'}</p>
              </div>
              <div>
                <span className="text-sm text-gray-600 dark:text-gray-300">Physical Test:</span>
                <p className="font-medium text-gray-900 dark:text-white">{record.physical_test || '-'}</p>
              </div>
              <div>
                <span className="text-sm text-gray-600 dark:text-gray-300">Survival Test:</span>
                <p className="font-medium text-gray-900 dark:text-white">
                  {record.survival_test !== null ? `${record.survival_test}%` : '-'}
                </p>
              </div>
            </div>

            <div className="mb-6">
              <h4 className="text-md font-semibold text-gray-900 dark:text-white mb-4 pb-2 border-b border-gray-200 dark:border-gray-700">PCR Test</h4>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <div>
                  <span className="text-sm text-gray-600 dark:text-gray-300">WSSV:</span>
                  <p className={`font-medium ${record.wssv === 'Positive' ? 'text-red-600' : 'text-green-600'}`}>
                    {record.wssv || '-'}
                  </p>
                </div>
                <div>
                  <span className="text-sm text-gray-600 dark:text-gray-300">EHP:</span>
                  <p className={`font-medium ${record.ehp === 'Positive' ? 'text-red-600' : 'text-green-600'}`}>
                    {record.ehp || '-'}
                  </p>
                </div>
                <div>
                  <span className="text-sm text-gray-600 dark:text-gray-300">Vibrio:</span>
                  <p className={`font-medium ${record.vibrio === 'Positive' ? 'text-red-600' : 'text-green-600'}`}>
                    {record.vibrio || '-'}
                  </p>
                </div>
                <div>
                  <span className="text-sm text-gray-600 dark:text-gray-300">IHHNV:</span>
                  <p className={`font-medium ${record.ihhnv === 'Positive' ? 'text-red-600' : 'text-green-600'}`}>
                    {record.ihhnv || '-'}
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
              <div>
                <span className="text-sm text-gray-600 dark:text-gray-300">Morphology Test:</span>
                <p className="font-medium text-gray-900 dark:text-white">{record.morphology_test || '-'}</p>
              </div>
              <div>
                <span className="text-sm text-gray-600 dark:text-gray-300">Hatchery Name:</span>
                <p className="font-medium text-gray-900 dark:text-white">{record.hatchery_name || '-'}</p>
              </div>
              <div>
                <span className="text-sm text-gray-600 dark:text-gray-300">Date of Stocking:</span>
                <p className="font-medium text-gray-900 dark:text-white">
                  {record.date_of_stocking ? new Date(record.date_of_stocking).toLocaleDateString() : '-'}
                </p>
              </div>
              <div>
                <span className="text-sm text-gray-600 dark:text-gray-300">Status:</span>
                <p className="font-medium text-gray-900 dark:text-white">{record.status || '-'}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <span className="text-sm text-gray-600 dark:text-gray-300">Stocking Density:</span>
                <p className="font-medium text-gray-900 dark:text-white">
                  {record.stocking_density !== null ? `${record.stocking_density} per cubic meter` : '-'}
                </p>
              </div>
              <div>
                <span className="text-sm text-gray-600 dark:text-gray-300">Total PL Stocked:</span>
                <p className="font-medium text-gray-900 dark:text-white">
                  {record.total_pl_stocked !== null ? `${record.total_pl_stocked} lakhs` : '-'}
                </p>
              </div>
            </div>
          </div>
        )
      )}
    </div>
  );
};
