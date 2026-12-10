import { useState, useEffect } from 'react';
import { Link2, Search, Plus, X } from 'lucide-react';
import { apiClient } from '../../lib/api-client';

interface Investor {
  id: string;
  name: string;
  email: string;
}

interface Pond {
  id: string;
  name: string;
  location: string;
  investor_id?: string;
  investor?: { name: string };
}

interface Investment {
  id: string;
  investor_id: string;
  pond_id: string;
  amount: number;
  share_percentage: number;
  investment_date: string;
  status: string;
  investor: { name: string };
  pond: { name: string; location: string };
}

export const InvestmentMapping = () => {
  const [investors, setInvestors] = useState<Investor[]>([]);
  const [ponds, setPonds] = useState<Pond[]>([]);
  const [investments, setInvestments] = useState<Investment[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showMappingModal, setShowMappingModal] = useState(false);
  const [selectedInvestor, setSelectedInvestor] = useState('');
  const [selectedPond, setSelectedPond] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [investorsData, pondsData, investmentsData] = await Promise.all([
        apiClient.investors.list().catch(() => []),
        apiClient.ponds.list().catch(() => []),
        apiClient.investments.mapping.list().catch(() => []),
      ]);

      const activeInvestors = Array.isArray(investorsData) 
        ? investorsData.filter((inv: any) => inv.status === 'active').sort((a: any, b: any) => a.name.localeCompare(b.name))
        : [];
      const sortedPonds = Array.isArray(pondsData) 
        ? pondsData.sort((a: any, b: any) => a.name.localeCompare(b.name))
        : [];
      const sortedInvestments = Array.isArray(investmentsData)
        ? investmentsData.sort((a: any, b: any) => new Date(b.investment_date).getTime() - new Date(a.investment_date).getTime())
        : [];

      setInvestors(activeInvestors);
      setPonds(sortedPonds);
      setInvestments(sortedInvestments as Investment[]);
    } catch (err: any) {
      console.error('Error fetching data:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleMapInvestorToPond = async () => {
    if (!selectedInvestor || !selectedPond) {
      setError('Please select both investor and pond');
      return;
    }

    try {
      await apiClient.ponds.update(selectedPond, { investor_id: selectedInvestor });

      setShowMappingModal(false);
      setSelectedInvestor('');
      setSelectedPond('');
      setError('');
      fetchData();
    } catch (err: any) {
      setError(err.message || 'Failed to map investor to pond');
    }
  };

  const handleUnmapPond = async (pondId: string) => {
    if (!confirm('Are you sure you want to remove this mapping?')) return;

    try {
      await apiClient.ponds.update(pondId, { investor_id: null });
      fetchData();
    } catch (err: any) {
      alert('Error removing mapping: ' + err.message);
    }
  };

  const filteredPonds = ponds.filter(
    (pond) =>
      pond.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      pond.location.toLowerCase().includes(searchTerm.toLowerCase()) ||
      pond.investor?.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">Loading mappings...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Investment Mapping</h2>
          <p className="text-gray-600 mt-1">Map investors to ponds and view existing mappings</p>
        </div>
        <button
          onClick={() => setShowMappingModal(true)}
          className="flex items-center space-x-2 bg-primary-600 text-white px-4 py-2 rounded-lg hover:bg-primary-700 transition-colors"
        >
          <Link2 className="w-5 h-5" />
          <span>Map Investor to Pond</span>
        </button>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
        <input
          type="text"
          placeholder="Search by pond name, location, or investor..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="bg-gradient-to-r from-primary-500 to-primary-600 text-white px-6 py-4">
            <h3 className="font-bold text-lg">Pond-Investor Mappings</h3>
          </div>
          <div className="p-6">
            <div className="space-y-3">
              {filteredPonds.length === 0 ? (
                <p className="text-gray-500 text-center py-4">No ponds found</p>
              ) : (
                filteredPonds.map((pond) => (
                  <div
                    key={pond.id}
                    className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                  >
                    <div className="flex-1">
                      <div className="font-semibold text-gray-900">{pond.name}</div>
                      <div className="text-sm text-gray-600">{pond.location}</div>
                      {pond.investor?.name && (
                        <div className="text-sm text-primary-600 mt-1 flex items-center">
                          <Link2 className="w-3 h-3 mr-1" />
                          {pond.investor.name}
                        </div>
                      )}
                    </div>
                    {pond.investor_id && (
                      <button
                        onClick={() => handleUnmapPond(pond.id)}
                        className="ml-4 text-red-600 hover:text-red-800"
                        title="Remove mapping"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="bg-gradient-to-r from-green-500 to-green-600 text-white px-6 py-4">
            <h3 className="font-bold text-lg">Active Investments</h3>
          </div>
          <div className="p-6">
            <div className="space-y-3">
              {investments.length === 0 ? (
                <p className="text-gray-500 text-center py-4">No investments found</p>
              ) : (
                investments.slice(0, 10).map((investment) => (
                  <div
                    key={investment.id}
                    className="p-4 bg-gray-50 rounded-lg"
                  >
                    <div className="font-semibold text-gray-900">{investment.investor?.name}</div>
                    <div className="text-sm text-gray-600">{investment.pond?.name}</div>
                    <div className="flex justify-between items-center mt-2">
                      <span className="text-sm text-gray-500">
                        {investment.share_percentage}% share
                      </span>
                      <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                        investment.status === 'active'
                          ? 'bg-green-100 text-green-800'
                          : 'bg-gray-100 text-gray-800'
                      }`}>
                        {investment.status}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {showMappingModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md">
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              <h2 className="text-xl font-bold text-gray-900">Map Investor to Pond</h2>
              <button
                onClick={() => {
                  setShowMappingModal(false);
                  setError('');
                  setSelectedInvestor('');
                  setSelectedPond('');
                }}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="p-6">
              {error && (
                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-4 text-sm">
                  {error}
                </div>
              )}

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Select Investor *
                  </label>
                  <select
                    value={selectedInvestor}
                    onChange={(e) => setSelectedInvestor(e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    required
                  >
                    <option value="">Choose an investor</option>
                    {investors.map((investor) => (
                      <option key={investor.id} value={investor.id}>
                        {investor.name} ({investor.email})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Select Pond *
                  </label>
                  <select
                    value={selectedPond}
                    onChange={(e) => setSelectedPond(e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    required
                  >
                    <option value="">Choose a pond</option>
                    {ponds.map((pond) => (
                      <option key={pond.id} value={pond.id}>
                        {pond.name} - {pond.location}
                        {pond.investor?.name ? ` (Currently: ${pond.investor.name})` : ''}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex space-x-3 mt-6">
                <button
                  type="button"
                  onClick={() => {
                    setShowMappingModal(false);
                    setError('');
                    setSelectedInvestor('');
                    setSelectedPond('');
                  }}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleMapInvestorToPond}
                  className="flex-1 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
                >
                  Map
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
