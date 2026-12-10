import { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { apiClient } from '../lib/api-client';

interface Pond {
  id: string;
  name: string;
  area_hectares: number;
  location: string;
  status: 'active' | 'inactive' | 'maintenance';
  investor_id?: string;
  executive_id?: string;
}

interface EditPondModalProps {
  pond: Pond;
  onClose: () => void;
  onSuccess: () => void;
}

interface Investor {
  id: string;
  name: string;
}

interface Employee {
  id: string;
  full_name: string;
}

export const EditPondModal = ({ pond, onClose, onSuccess }: EditPondModalProps) => {
  const [formData, setFormData] = useState({
    name: pond.name,
    area_hectares: pond.area_hectares.toString(),
    location: pond.location || '',
    status: pond.status,
    investor_id: pond.investor_id || '',
    executive_id: pond.executive_id || '',
  });
  const [checklist, setChecklist] = useState({
    pond_measurements: 'YTD',
    source_water_quality_test: 'Poor',
    pond_preparation: 'YTD',
    soil_quality_test: 'Poor',
    soil_preparation: 'YTD',
    water_test: 'YTD',
    mineralization_of_water: 'YTD',
    seed_survival_test: '',
    seed_morphology: 'Poor',
    pcr_test: 'Negative',
    stocking_date: '',
  });
  const [investors, setInvestors] = useState<Investor[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchData();
  }, [pond.id]);

  const fetchData = async () => {
    try {
      const [checklistData, investorsData, employeesData] = await Promise.all([
        apiClient.preStockingChecklists.getByPond(pond.id).catch(() => null),
        apiClient.investors.list().catch(() => []),
        apiClient.employees.list().catch(() => []),
      ]);

      if (checklistData) {
        setChecklist({
          pond_measurements: checklistData.pond_measurements || 'YTD',
          source_water_quality_test: checklistData.source_water_quality_test || 'Poor',
          pond_preparation: checklistData.pond_preparation || 'YTD',
          soil_quality_test: checklistData.soil_quality_test || 'Poor',
          soil_preparation: checklistData.soil_preparation || 'YTD',
          water_test: checklistData.water_test || 'YTD',
          mineralization_of_water: checklistData.mineralization_of_water || 'YTD',
          seed_survival_test: checklistData.seed_survival_test ? checklistData.seed_survival_test.toString() : '',
          seed_morphology: checklistData.seed_morphology || 'Poor',
          pcr_test: checklistData.pcr_test || 'Negative',
          stocking_date: checklistData.stocking_date || '',
        });
      }

      const activeInvestors = Array.isArray(investorsData) 
        ? investorsData.filter((inv: any) => inv.status === 'active').sort((a: any, b: any) => a.name.localeCompare(b.name))
        : [];
      const activeEmployees = Array.isArray(employeesData)
        ? employeesData.filter((emp: any) => emp.status === 'active').sort((a: any, b: any) => a.full_name.localeCompare(b.full_name))
        : [];

      setInvestors(activeInvestors);
      setEmployees(activeEmployees);
    } catch (err: any) {
      console.error('Error fetching data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSaving(true);

    try {
      await apiClient.ponds.update(pond.id, {
        name: formData.name,
        area_hectares: parseFloat(formData.area_hectares),
        location: formData.location,
        status: formData.status,
        investor_id: formData.investor_id || null,
        executive_id: formData.executive_id || null,
      });

      const checklistData = {
        pond_id: pond.id,
        pond_measurements: checklist.pond_measurements,
        source_water_quality_test: checklist.source_water_quality_test,
        pond_preparation: checklist.pond_preparation,
        soil_quality_test: checklist.soil_quality_test,
        soil_preparation: checklist.soil_preparation,
        water_test: checklist.water_test,
        mineralization_of_water: checklist.mineralization_of_water,
        seed_survival_test: checklist.seed_survival_test ? parseFloat(checklist.seed_survival_test) : 0,
        seed_morphology: checklist.seed_morphology,
        pcr_test: checklist.pcr_test,
        stocking_date: checklist.stocking_date || null,
      };

      try {
        const existingChecklist = await apiClient.preStockingChecklists.getByPond(pond.id);
        if (existingChecklist?.id) {
          await apiClient.preStockingChecklists.update(existingChecklist.id, checklistData);
        } else {
          await apiClient.preStockingChecklists.create(checklistData);
        }
      } catch (checklistErr: any) {
        
        if (checklistErr.message?.includes('not found') || checklistErr.message?.includes('404')) {
          await apiClient.preStockingChecklists.create(checklistData);
        } else {
          throw checklistErr;
        }
      }

      onSuccess();
    } catch (err: any) {
      setError(err.message || 'Failed to update pond');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
        <div className="bg-white rounded-xl shadow-xl p-8">
          <div className="text-center">Loading pond data...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <h2 className="text-xl font-bold text-gray-900">Edit Pond</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto">
          <div className="p-6">
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6 text-sm">
                {error}
              </div>
            )}

            <div className="mb-8">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Pond Information</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Pond Name *
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Area (hectares) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={formData.area_hectares}
                    onChange={(e) => setFormData({ ...formData, area_hectares: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Location
                  </label>
                  <input
                    type="text"
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Status *
                  </label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    required
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                    <option value="maintenance">Maintenance</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Investor Name
                  </label>
                  <select
                    value={formData.investor_id}
                    onChange={(e) => setFormData({ ...formData, investor_id: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  >
                    <option value="">Select Investor</option>
                    {investors.map((investor) => (
                      <option key={investor.id} value={investor.id}>
                        {investor.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Executive Name
                  </label>
                  <select
                    value={formData.executive_id}
                    onChange={(e) => setFormData({ ...formData, executive_id: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  >
                    <option value="">Select Executive</option>
                    {employees.map((employee) => (
                      <option key={employee.id} value={employee.id}>
                        {employee.full_name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Pre-Stocking Checklist</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    1. Pond measurements
                  </label>
                  <select
                    value={checklist.pond_measurements}
                    onChange={(e) => setChecklist({ ...checklist, pond_measurements: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  >
                    <option value="YTD">YTD</option>
                    <option value="Done">Done</option>
                    <option value="Onhold">Onhold</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    2. Source water quality test
                  </label>
                  <select
                    value={checklist.source_water_quality_test}
                    onChange={(e) => setChecklist({ ...checklist, source_water_quality_test: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  >
                    <option value="Poor">Poor</option>
                    <option value="Good">Good</option>
                    <option value="Optimum">Optimum</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    3. Pond preparation
                  </label>
                  <select
                    value={checklist.pond_preparation}
                    onChange={(e) => setChecklist({ ...checklist, pond_preparation: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  >
                    <option value="YTD">YTD</option>
                    <option value="Done">Done</option>
                    <option value="Onhold">Onhold</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    4. Soil quality test
                  </label>
                  <select
                    value={checklist.soil_quality_test}
                    onChange={(e) => setChecklist({ ...checklist, soil_quality_test: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  >
                    <option value="Poor">Poor</option>
                    <option value="Good">Good</option>
                    <option value="Optimum">Optimum</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    5. Soil preparation
                  </label>
                  <select
                    value={checklist.soil_preparation}
                    onChange={(e) => setChecklist({ ...checklist, soil_preparation: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  >
                    <option value="YTD">YTD</option>
                    <option value="Done">Done</option>
                    <option value="Onhold">Onhold</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    6. Water test
                  </label>
                  <select
                    value={checklist.water_test}
                    onChange={(e) => setChecklist({ ...checklist, water_test: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  >
                    <option value="YTD">YTD</option>
                    <option value="Done">Done</option>
                    <option value="Onhold">Onhold</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    7. Mineralization of water
                  </label>
                  <select
                    value={checklist.mineralization_of_water}
                    onChange={(e) => setChecklist({ ...checklist, mineralization_of_water: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  >
                    <option value="YTD">YTD</option>
                    <option value="Done">Done</option>
                    <option value="Onhold">Onhold</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    8. Seed survival test (72 hrs) - %
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    max="100"
                    value={checklist.seed_survival_test}
                    onChange={(e) => setChecklist({ ...checklist, seed_survival_test: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    placeholder="Enter percentage"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    9. Seed morphology
                  </label>
                  <select
                    value={checklist.seed_morphology}
                    onChange={(e) => setChecklist({ ...checklist, seed_morphology: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  >
                    <option value="Poor">Poor</option>
                    <option value="Good">Good</option>
                    <option value="Optimum">Optimum</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    10. PCR test
                  </label>
                  <select
                    value={checklist.pcr_test}
                    onChange={(e) => setChecklist({ ...checklist, pcr_test: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  >
                    <option value="Negative">Negative</option>
                    <option value="Positive">Positive</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    11. Stocking date
                  </label>
                  <input
                    type="date"
                    value={checklist.stocking_date}
                    onChange={(e) => setChecklist({ ...checklist, stocking_date: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="sticky bottom-0 bg-white border-t border-gray-200 p-6">
            <div className="flex space-x-3">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="flex-1 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
