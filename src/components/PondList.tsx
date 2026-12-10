import { useState, useEffect } from 'react';
import { Waves, MapPin, Users, Briefcase, ChevronLeft, ChevronRight, ChevronDown, ChevronRight as ChevronRightIcon, Edit2, Eye } from 'lucide-react';
import { apiClient } from '../lib/api-client';

interface Pond {
  id: string;
  name: string;
  area_hectares: number;
  location: string;
  status: 'active' | 'inactive' | 'maintenance';
  created_at: string;
  investor_name?: string;
  executive_name?: string;
}

interface Checklist {
  pond_measurements: string;
  source_water_quality_test: string;
  pond_preparation: string;
  soil_quality_test: string;
  soil_preparation: string;
  water_test: string;
  mineralization_of_water: string;
  seed_survival_test: number;
  seed_morphology: string;
  pcr_test: string;
  stocking_date: string;
}

interface PondListProps {
  ponds: Pond[];
  onSelectPond: (pond: Pond) => void;
  onEditPond: (pond: Pond) => void;
  onUpdate: () => void;
}

export const PondList = ({ ponds, onSelectPond, onEditPond }: PondListProps) => {
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);
  const [expandedPond, setExpandedPond] = useState<string | null>(null);
  const [checklists, setChecklists] = useState<Record<string, Checklist>>({});

  useEffect(() => {
    if (expandedPond && !checklists[expandedPond]) {
      fetchChecklist(expandedPond);
    }
  }, [expandedPond]);

  const fetchChecklist = async (pondId: string) => {
    try {
      const data = await apiClient.preStockingChecklists.getByPond(pondId);

      if (data) {
        setChecklists(prev => ({
          ...prev,
          [pondId]: data
        }));
      }
    } catch (err) {
      console.error('Error fetching checklist:', err);
    }
  };

  const togglePond = (pondId: string) => {
    setExpandedPond(expandedPond === pondId ? null : pondId);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'inactive':
        return 'bg-gray-100 text-gray-800 border-gray-200';
      case 'maintenance':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getQualityColor = (quality: string) => {
    switch (quality) {
      case 'Optimum':
        return 'bg-green-100 text-green-800';
      case 'Good':
        return 'bg-primary-100 text-primary-800';
      case 'Poor':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusBadgeColor = (status: string) => {
    switch (status) {
      case 'Done':
        return 'bg-green-100 text-green-800';
      case 'YTD':
        return 'bg-yellow-100 text-yellow-800';
      case 'Onhold':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getPCRColor = (result: string) => {
    return result === 'Negative'
      ? 'bg-green-100 text-green-800'
      : 'bg-red-100 text-red-800';
  };

  const totalPages = Math.ceil(ponds.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentPonds = ponds.slice(startIndex, endIndex);

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  if (ponds.length === 0) {
    return (
      <div className="text-center py-12 bg-white dark:bg-gray-800 rounded-xl border-2 border-dashed border-gray-300">
        <Waves className="w-16 h-16 text-gray-400 mx-auto mb-4" />
        <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">No ponds yet</h3>
        <p className="text-gray-600 dark:text-gray-300">Get started by adding your first pond</p>
      </div>
    );
  }

  return (
    <>
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50 border-b border-gray-200 dark:border-gray-700">
              <tr>
                <th className="px-6 py-4 text-left text-xs font-semibold text-slate-700 uppercase tracking-wider w-12">
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-slate-700 uppercase tracking-wider">
                  Pond Name
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-slate-700 uppercase tracking-wider">
                  Investor
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-slate-700 uppercase tracking-wider">
                  Executive
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-slate-700 uppercase tracking-wider">
                  Location
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-slate-700 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-slate-700 uppercase tracking-wider">
                  Created Date
                </th>
                <th className="px-6 py-4 text-right text-xs font-semibold text-slate-700 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {currentPonds.map((pond) => {
                const isExpanded = expandedPond === pond.id;
                const checklist = checklists[pond.id];

                return (
                  <>
                    <tr key={pond.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-6 py-4">
                        <button
                          onClick={() => togglePond(pond.id)}
                          className="text-gray-400 hover:text-gray-600 dark:text-gray-300 transition-colors"
                        >
                          {isExpanded ? (
                            <ChevronDown className="w-5 h-5" />
                          ) : (
                            <ChevronRightIcon className="w-5 h-5" />
                          )}
                        </button>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center space-x-3">
                          <div className="bg-gradient-to-br from-primary-500 to-primary-900 p-2 rounded-lg">
                            <Waves className="w-4 h-4 text-white" />
                          </div>
                          <span className="font-semibold text-gray-900 dark:text-white">{pond.name}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600 dark:text-gray-300">
                        <div className="flex items-center space-x-1">
                          <Users className="w-4 h-4" />
                          <span>{pond.investor_name || '-'}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600 dark:text-gray-300">
                        <div className="flex items-center space-x-1">
                          <Briefcase className="w-4 h-4" />
                          <span>{pond.executive_name || '-'}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600 dark:text-gray-300">
                        <div className="flex items-center space-x-1">
                          <MapPin className="w-4 h-4" />
                          <span>{pond.location || 'No location set'}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex px-3 py-1 rounded-full text-xs font-medium border capitalize ${getStatusColor(pond.status)}`}>
                          {pond.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600 dark:text-gray-300">
                        {new Date(pond.created_at).toLocaleDateString('en-IN')}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end space-x-2">
                          <button
                            onClick={() => onEditPond(pond)}
                            className="inline-flex items-center space-x-1 px-3 py-2 text-sm font-medium text-primary-600 hover:bg-primary-50 rounded-lg transition-colors"
                          >
                            <Edit2 className="w-4 h-4" />
                            <span>Edit</span>
                          </button>
                          <button
                            onClick={() => onSelectPond(pond)}
                            className="inline-flex items-center space-x-1 px-3 py-2 text-sm font-medium text-cyan-600 hover:bg-cyan-50 rounded-lg transition-colors"
                          >
                            <Eye className="w-4 h-4" />
                            <span>View</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                    {isExpanded && (
                      <tr key={`${pond.id}-details`}>
                        <td colSpan={8} className="px-6 py-6 bg-slate-50 border-t border-gray-200 dark:border-gray-700">
                          <h4 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Pre-Stocking Checklist</h4>

                          {!checklist ? (
                            <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 mx-auto mb-2"></div>
                              Loading checklist...
                            </div>
                          ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                  1. Pond measurements
                                </label>
                                <span className={`inline-flex px-3 py-1 rounded-full text-xs font-medium ${getStatusBadgeColor(checklist.pond_measurements)}`}>
                                  {checklist.pond_measurements}
                                </span>
                              </div>

                              <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                  2. Source water quality test
                                </label>
                                <span className={`inline-flex px-3 py-1 rounded-full text-xs font-medium ${getQualityColor(checklist.source_water_quality_test)}`}>
                                  {checklist.source_water_quality_test}
                                </span>
                              </div>

                              <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                  3. Pond preparation
                                </label>
                                <span className={`inline-flex px-3 py-1 rounded-full text-xs font-medium ${getStatusBadgeColor(checklist.pond_preparation)}`}>
                                  {checklist.pond_preparation}
                                </span>
                              </div>

                              <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                  4. Soil quality test
                                </label>
                                <span className={`inline-flex px-3 py-1 rounded-full text-xs font-medium ${getQualityColor(checklist.soil_quality_test)}`}>
                                  {checklist.soil_quality_test}
                                </span>
                              </div>

                              <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                  5. Soil preparation
                                </label>
                                <span className={`inline-flex px-3 py-1 rounded-full text-xs font-medium ${getStatusBadgeColor(checklist.soil_preparation)}`}>
                                  {checklist.soil_preparation}
                                </span>
                              </div>

                              <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                  6. Water test
                                </label>
                                <span className={`inline-flex px-3 py-1 rounded-full text-xs font-medium ${getStatusBadgeColor(checklist.water_test)}`}>
                                  {checklist.water_test}
                                </span>
                              </div>

                              <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                  7. Mineralization of water
                                </label>
                                <span className={`inline-flex px-3 py-1 rounded-full text-xs font-medium ${getStatusBadgeColor(checklist.mineralization_of_water)}`}>
                                  {checklist.mineralization_of_water}
                                </span>
                              </div>

                              <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                  8. Seed survival test (72 hrs)
                                </label>
                                <div className="text-lg font-semibold text-gray-900 dark:text-white">
                                  {checklist.seed_survival_test ? `${checklist.seed_survival_test}%` : 'Not recorded'}
                                </div>
                              </div>

                              <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                  9. Seed morphology
                                </label>
                                <span className={`inline-flex px-3 py-1 rounded-full text-xs font-medium ${getQualityColor(checklist.seed_morphology)}`}>
                                  {checklist.seed_morphology}
                                </span>
                              </div>

                              <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                  10. PCR test
                                </label>
                                <span className={`inline-flex px-3 py-1 rounded-full text-xs font-medium ${getPCRColor(checklist.pcr_test)}`}>
                                  {checklist.pcr_test}
                                </span>
                              </div>

                              <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                  11. Stocking date
                                </label>
                                <div className="text-lg font-semibold text-gray-900 dark:text-white">
                                  {checklist.stocking_date ? new Date(checklist.stocking_date).toLocaleDateString('en-IN') : 'Not set'}
                                </div>
                              </div>
                            </div>
                          )}
                        </td>
                      </tr>
                    )}
                  </>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between mt-6">
          <div className="text-sm text-gray-600 dark:text-gray-300">
            Showing {startIndex + 1} to {Math.min(endIndex, ponds.length)} of {ponds.length} ponds
          </div>
          <div className="flex space-x-2">
            <button
              onClick={() => handlePageChange(currentPage - 1)}
              disabled={currentPage === 1}
              className="flex items-center space-x-1 px-3 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 dark:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Previous</span>
            </button>
            <div className="flex space-x-1">
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                <button
                  key={page}
                  onClick={() => handlePageChange(page)}
                  className={`px-3 py-2 rounded-lg transition-colors ${
                    currentPage === page
                      ? 'bg-gradient-to-r from-primary-500 to-primary-900 text-white'
                      : 'border border-gray-300 hover:bg-gray-50'
                  }`}
                >
                  {page}
                </button>
              ))}
            </div>
            <button
              onClick={() => handlePageChange(currentPage + 1)}
              disabled={currentPage === totalPages}
              className="flex items-center space-x-1 px-3 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 dark:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <span>Next</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </>
  );
};
