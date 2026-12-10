import { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { apiClient } from '../../lib/api-client';

interface Investment {
  id: string;
  investor_id: string;
  pond_id: string;
  amount: number;
  currency: string;
  investment_date: string;
  share_percentage: number;
  status: string;
  notes: string;
  lock_down_period?: string;
  culture?: string;
  culture_days?: number;
  total_culture_per_year?: number;
  current_culture?: string;
  returns_collection_term?: number;
}

interface EditInvestmentModalProps {
  investment: Investment;
  onClose: () => void;
  onSuccess: () => void;
}

interface Investor {
  id: string;
  name: string;
}

interface Pond {
  id: string;
  name: string;
}

export const EditInvestmentModal = ({ investment, onClose, onSuccess }: EditInvestmentModalProps) => {
  const [investors, setInvestors] = useState<Investor[]>([]);
  const [ponds, setPonds] = useState<Pond[]>([]);
  const [formData, setFormData] = useState({
    investor_id: investment.investor_id,
    pond_id: investment.pond_id,
    amount: investment.amount.toString(),
    currency: investment.currency,
    investment_date: investment.investment_date,
    share_percentage: investment.share_percentage.toString(),
    status: investment.status,
    notes: investment.notes || '',
    lock_down_period: investment.lock_down_period || '',
    culture: investment.culture || '',
    culture_days: investment.culture_days?.toString() || '',
    total_culture_per_year: investment.total_culture_per_year?.toString() || '',
    current_culture: investment.current_culture || '',
    returns_collection_term: investment.returns_collection_term?.toString() || '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchInvestorsAndPonds();
  }, []);

  const fetchInvestorsAndPonds = async () => {
    try {
      const [investorsData, pondsData] = await Promise.all([
        apiClient.investors.list().catch(() => []),
        apiClient.ponds.list().catch(() => []),
      ]);

      const activeInvestors = Array.isArray(investorsData) 
        ? investorsData.filter((inv: any) => inv.status === 'active')
        : [];
      setInvestors(activeInvestors);
      setPonds(Array.isArray(pondsData) ? pondsData : []);
    } catch (error: any) {
      console.error('Error fetching data:', error.message);
    }
  };

  const calculateReturnDates = (investmentDate: string) => {
    if (!investmentDate) return {};

    const baseDate = new Date(investmentDate);

    return {
      first_term_return_date: new Date(baseDate.getTime() + 6 * 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      second_term_return_date: new Date(baseDate.getTime() + 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      third_term_return_date: new Date(baseDate.getTime() + 1.5 * 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      fourth_term_return_date: new Date(baseDate.getTime() + 2 * 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      fifth_term_return_date: new Date(baseDate.getTime() + 2.5 * 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      sixth_term_return_date: new Date(baseDate.getTime() + 3 * 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      investment_maturity_date: new Date(baseDate.getTime() + (3 * 365 + 60) * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    };
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const returnDates = calculateReturnDates(formData.investment_date);

      await apiClient.investments.update(investment.id, {
        investor_id: formData.investor_id,
        pond_id: formData.pond_id,
        amount: parseFloat(formData.amount),
        currency: formData.currency,
        investment_date: formData.investment_date,
        share_percentage: parseFloat(formData.share_percentage),
        status: formData.status,
        notes: formData.notes || null,
        lock_down_period: formData.lock_down_period || null,
        culture: formData.culture || null,
        culture_days: formData.culture_days ? parseInt(formData.culture_days) : null,
        total_culture_per_year: formData.total_culture_per_year ? parseFloat(formData.total_culture_per_year) : null,
        current_culture: formData.current_culture || null,
        returns_collection_term: formData.returns_collection_term ? parseInt(formData.returns_collection_term) : null,
        ...returnDates,
      });

      const pondChanged = investment.pond_id !== formData.pond_id;
      const investorChanged = investment.investor_id !== formData.investor_id;

      if (pondChanged || investorChanged) {
        await apiClient.ponds.update(formData.pond_id, { investor_id: formData.investor_id });

        if (pondChanged) {
          const remaining = await apiClient.investments.list(investment.investor_id).catch(() => []);
          const remainingList = Array.isArray(remaining) ? remaining : [];
          const stillOnOldPond = remainingList.filter(
            (inv: any) => inv.pond_id === investment.pond_id && inv.id !== investment.id
          );

          if (stillOnOldPond.length === 0) {
            await apiClient.ponds.update(investment.pond_id, { investor_id: null });
          }
        }
      }

      onSuccess();
    } catch (err: any) {
      setError(err.message || 'Failed to update investment');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-4xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <h2 className="text-xl font-bold text-gray-900">Edit Investment</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-4 text-sm">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Investor *
              </label>
              <select
                value={formData.investor_id}
                onChange={(e) => setFormData({ ...formData, investor_id: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                required
              >
                <option value="">Select investor</option>
                {investors.map((investor) => (
                  <option key={investor.id} value={investor.id}>
                    {investor.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Pond *
              </label>
              <select
                value={formData.pond_id}
                onChange={(e) => setFormData({ ...formData, pond_id: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                required
              >
                <option value="">Select pond</option>
                {ponds.map((pond) => (
                  <option key={pond.id} value={pond.id}>
                    {pond.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Amount *
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={formData.amount}
                onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Currency *
              </label>
              <select
                value={formData.currency}
                onChange={(e) => setFormData({ ...formData, currency: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                required
              >
                <option value="USD">USD</option>
                <option value="INR">INR</option>
                <option value="EUR">EUR</option>
                <option value="GBP">GBP</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Share Percentage *
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                max="100"
                value={formData.share_percentage}
                onChange={(e) => setFormData({ ...formData, share_percentage: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Investment Date *
              </label>
              <input
                type="date"
                value={formData.investment_date}
                onChange={(e) => setFormData({ ...formData, investment_date: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Status *
              </label>
              <select
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                required
              >
                <option value="active">Active</option>
                <option value="completed">Completed</option>
                <option value="withdrawn">Withdrawn</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Lock Down Period
              </label>
              <input
                type="text"
                value={formData.lock_down_period}
                onChange={(e) => setFormData({ ...formData, lock_down_period: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                placeholder="e.g., 6 months"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Culture
              </label>
              <input
                type="text"
                value={formData.culture}
                onChange={(e) => setFormData({ ...formData, culture: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                placeholder="Culture details"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Culture Days (Max 120)
              </label>
              <input
                type="number"
                min="1"
                max="120"
                value={formData.culture_days}
                onChange={(e) => setFormData({ ...formData, culture_days: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                placeholder="e.g., 90"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Total Culture per Year
              </label>
              <input
                type="number"
                step="0.1"
                min="0"
                value={formData.total_culture_per_year}
                onChange={(e) => setFormData({ ...formData, total_culture_per_year: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                placeholder="e.g., 3"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Current Culture
              </label>
              <select
                value={formData.current_culture}
                onChange={(e) => setFormData({ ...formData, current_culture: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              >
                <option value="">Select current culture</option>
                <option value="Culture 1">Culture 1</option>
                <option value="Culture 2">Culture 2</option>
                <option value="Culture 3">Culture 3</option>
                <option value="Culture 4">Culture 4</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Returns Collection Term (per year)
              </label>
              <input
                type="number"
                min="1"
                max="6"
                value={formData.returns_collection_term}
                onChange={(e) => setFormData({ ...formData, returns_collection_term: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                placeholder="e.g., 2"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Notes
              </label>
              <textarea
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                rows={3}
              />

            </div>
          </div>

          <div className="flex space-x-3 mt-6">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors disabled:opacity-50"
            >
              {loading ? 'Updating...' : 'Update Investment'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
