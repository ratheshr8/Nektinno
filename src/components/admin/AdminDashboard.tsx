import { useState, useEffect } from 'react';
import { apiClient } from '../../lib/api-client';
import { BarChart3, TrendingUp, AlertCircle, MapPin } from 'lucide-react';

interface PondData {
  id: string;
  name: string;
  location: string;
  stocking_date: string | null;
  doc: number;
  biomass: number;
  aerator_capacity: number;
  do: number;
  ph: number;
  salinity: number;
  temperature: number;
  weight_gain: number;
  abw: number;
  last_sample_date: string | null;
  cumulative_feed: number;
  fcr: number;
}

interface LocationSummary {
  location: string;
  count: number;
}

interface GrowthData {
  day: number;
  actualWeight: number;
  standardWeight: number;
}

interface WaterQualityData {
  date: string;
  time: string;
  do: number;
  ph: number;
  temperature: number;
}

interface InvestorPayment {
  investor_name: string;
  due_date: string;
  amount: number;
  currency: string;
}

export default function AdminDashboard() {
  const [loading, setLoading] = useState(true);
  const [activePondsCount, setActivePondsCount] = useState(0);
  const [locationSummary, setLocationSummary] = useState<LocationSummary[]>([]);
  const [pondData, setPondData] = useState<PondData[]>([]);
  const [growthData, setGrowthData] = useState<GrowthData[]>([]);
  const [waterQualityData, setWaterQualityData] = useState<WaterQualityData[]>([]);
  const [investorPayments, setInvestorPayments] = useState<InvestorPayment[]>([]);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      await Promise.all([
        loadActivePondsCount(),
        loadLocationSummary(),
        loadPondDetails(),
        loadGrowthData(),
        loadWaterQualityData(),
        loadInvestorPayments(),
      ]);
    } catch (error) {
      console.error('Error loading dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadActivePondsCount = async () => {
    try {
      const dashboard = await apiClient.reports.dashboard();
      if (dashboard?.activePonds != null) {
        setActivePondsCount(dashboard.activePonds);
        return;
      }
    } catch {
      
    }

    const ponds = await apiClient.ponds.list();
    const active = (Array.isArray(ponds) ? ponds : []).filter((p: any) => p.status === 'active');
    setActivePondsCount(active.length);
  };

  const loadLocationSummary = async () => {
    const ponds = await apiClient.ponds.list();
    const active = (Array.isArray(ponds) ? ponds : []).filter((p: any) => p.status === 'active');

    const summary: { [key: string]: number } = {};
    active.forEach((pond: any) => {
      const location = pond.location || 'Unknown';
      summary[location] = (summary[location] || 0) + 1;
    });

    const summaryArray = Object.entries(summary).map(([location, count]) => ({
      location,
      count,
    }));

    setLocationSummary(summaryArray);
  };

  const loadPondDetails = async () => {
    const ponds = await apiClient.ponds.list();
    const activePonds = (Array.isArray(ponds) ? ponds : []).filter((p: any) => p.status === 'active');

    const pondDetails = await Promise.all(
      activePonds.map(async (pond: any) => {
        const [checklist, samples, waterQuality, waterPrep, feed] = await Promise.all([
          apiClient.preStockingChecklists.getByPond(pond.id).catch(() => null),
          apiClient.sampling.listByPond(pond.id).catch(() => []),
          apiClient.waterQuality.listByPond(pond.id).catch(() => []),
          apiClient.waterPrep.listByPond(pond.id).catch(() => []),
          apiClient.feedManagement.listByPond(pond.id).catch(() => []),
        ]);

        const samplesList = Array.isArray(samples) ? samples : [];
        const waterQualityList = Array.isArray(waterQuality) ? waterQuality : [];
        const waterPrepList = Array.isArray(waterPrep) ? waterPrep : [];
        const feedList = Array.isArray(feed) ? feed : [];

        const latestSample = samplesList.sort((a: any, b: any) =>
          new Date(b.date_of_sampling || b.sampling_date || 0).getTime() -
          new Date(a.date_of_sampling || a.sampling_date || 0).getTime()
        )[0];
        const latestWaterQuality = waterQualityList.sort((a: any, b: any) =>
          new Date(b.test_date || 0).getTime() - new Date(a.test_date || 0).getTime()
        )[0];
        const latestWaterPrep = waterPrepList.sort((a: any, b: any) =>
          new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime()
        )[0];
        const latestFeed = feedList.sort((a: any, b: any) =>
          new Date(b.feed_date || b.feeding_date || 0).getTime() -
          new Date(a.feed_date || a.feeding_date || 0).getTime()
        )[0];

        const stockingDate = checklist?.stocking_date || null;
        const doc = latestSample?.culture_days || latestSample?.doc || 0;
        const biomass = latestSample?.biomass_estimation || 0;
        const aeratorCapacity = latestWaterPrep?.aerator_capacity_hp || 0;
        const dissolved_oxygen = latestWaterQuality?.dissolved_oxygen || 0;
        const ph = latestWaterQuality?.ph || 0;
        const salinity = latestWaterQuality?.salinity_ppt || 0;
        const temperature = latestWaterQuality?.temperature_c || 0;
        const weightGain = latestSample?.weight_gain || 0;
        const abw = latestSample?.final_abw || latestSample?.average_body_weight || 0;
        const lastSampleDate = latestSample?.date_of_sampling || latestSample?.sampling_date || null;
        const cumulativeFeed = latestFeed?.cumulative_feed || 0;
        const fcr = biomass > 0 ? cumulativeFeed / biomass : 0;

        return {
          id: pond.id,
          name: pond.name,
          location: pond.location,
          stocking_date: stockingDate,
          doc,
          biomass,
          aerator_capacity: aeratorCapacity,
          do: dissolved_oxygen,
          ph,
          salinity,
          temperature,
          weight_gain: weightGain,
          abw,
          last_sample_date: lastSampleDate,
          cumulative_feed: cumulativeFeed,
          fcr,
        };
      })
    );

    setPondData(pondDetails);
  };

  const loadGrowthData = async () => {
    const ponds = await apiClient.ponds.list();
    const pondsList = Array.isArray(ponds) ? ponds : [];
    const sampleLists = await Promise.all(
      pondsList.map((pond: any) => apiClient.sampling.listByPond(pond.id).catch(() => []))
    );
    const data = sampleLists.flatMap((list) => (Array.isArray(list) ? list : []));

    const standardGrowthRate = 0.15;

    const growthMap = new Map<number, number[]>();
    data.forEach((sample: any) => {
      const day = sample.culture_days ?? sample.doc;
      const weight = sample.final_abw || sample.average_body_weight || 0;
      if (day == null) return;
      if (!growthMap.has(day)) {
        growthMap.set(day, []);
      }
      growthMap.get(day)!.push(weight);
    });

    const processedData: GrowthData[] = [];
    growthMap.forEach((weights, day) => {
      const avgWeight = weights.reduce((sum, w) => sum + w, 0) / weights.length;
      const standardWeight = 0.01 + day * standardGrowthRate;
      processedData.push({
        day,
        actualWeight: avgWeight,
        standardWeight,
      });
    });

    processedData.sort((a, b) => a.day - b.day);
    setGrowthData(processedData);
  };

  const loadWaterQualityData = async () => {
    const ponds = await apiClient.ponds.list();
    const pondsList = Array.isArray(ponds) ? ponds : [];
    const qualityLists = await Promise.all(
      pondsList.map((pond: any) => apiClient.waterQuality.listByPond(pond.id).catch(() => []))
    );
    const data = qualityLists
      .flatMap((list) => (Array.isArray(list) ? list : []))
      .sort((a: any, b: any) => new Date(b.test_date || 0).getTime() - new Date(a.test_date || 0).getTime())
      .slice(0, 100);

    const processedData: WaterQualityData[] = data.map((item: any) => {
      const date = new Date(item.test_date);
      return {
        date: date.toLocaleDateString('en-IN'),
        time: date.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
        do: item.dissolved_oxygen || 0,
        ph: item.ph || 0,
        temperature: item.temperature_c || 0,
      };
    });

    setWaterQualityData(processedData);
  };

  const loadInvestorPayments = async () => {
    const [investors, investments] = await Promise.all([
      apiClient.investors.list().catch(() => []),
      apiClient.investments.list('').catch(() => []),
    ]);

    const investorsList = Array.isArray(investors)
      ? investors
      : Array.isArray((investors as any)?.investors)
        ? (investors as any).investors
        : [];
    const investmentsList = Array.isArray(investments)
      ? investments
      : Array.isArray((investments as any)?.investments)
        ? (investments as any).investments
        : [];

    const investorNameMap = new Map(investorsList.map((inv: any) => [inv.id, inv.name]));

    const today = new Date();
    const sixtyDaysFromNow = new Date();
    sixtyDaysFromNow.setDate(today.getDate() + 60);

    const payments: InvestorPayment[] = [];
    investmentsList
      .filter((investment: any) => investment.status === 'active')
      .forEach((investment: any) => {
        const investorName =
          investment.investor?.name ||
          investment.investor_name ||
          investorNameMap.get(investment.investor_id) ||
          'Unknown';
        const amount = investment.amount;
        const currency = investment.currency || 'USD';

        [
          investment.first_term_return_date,
          investment.second_term_return_date,
          investment.third_term_return_date,
          investment.fourth_term_return_date,
          investment.fifth_term_return_date,
          investment.sixth_term_return_date,
          investment.expected_return_date,
        ].forEach((date) => {
          if (date) {
            const dueDate = new Date(date);
            if (dueDate >= today && dueDate <= sixtyDaysFromNow) {
              payments.push({
                investor_name: investorName,
                due_date: date,
                amount,
                currency,
              });
            }
          }
        });
      });

    payments.sort((a, b) => new Date(a.due_date).getTime() - new Date(b.due_date).getTime());
    setInvestorPayments(payments);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <div className="bg-white dark:bg-gray-800 dark:bg-gray-800 rounded-xl shadow-lg p-6 border border-gray-200 dark:border-gray-700 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-300 dark:text-gray-400 font-medium">Active Ponds in Culture</p>
              <p className="text-3xl font-bold text-primary-600 dark:text-primary-400 mt-2">{activePondsCount}</p>
            </div>
            <div className="p-3 bg-primary-100 dark:bg-primary-900/30 rounded-lg">
              <BarChart3 className="w-8 h-8 text-primary-600 dark:text-primary-400" />
            </div>
          </div>
        </div>

        {locationSummary.map((loc, index) => (
          <div key={index} className="bg-white dark:bg-gray-800 dark:bg-gray-800 rounded-xl shadow-lg p-6 border border-gray-200 dark:border-gray-700 dark:border-gray-700">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-300 dark:text-gray-400 font-medium">{loc.location}</p>
                <p className="text-3xl font-bold text-green-600 dark:text-green-400 mt-2">{loc.count}</p>
              </div>
              <div className="p-3 bg-green-100 dark:bg-green-900/30 rounded-lg">
                <MapPin className="w-8 h-8 text-green-600 dark:text-green-400" />
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="bg-white dark:bg-gray-800 dark:bg-gray-800 rounded-xl shadow-lg p-6 border border-gray-200 dark:border-gray-700 dark:border-gray-700">
        <h3 className="text-lg font-bold text-gray-800 dark:text-gray-100 dark:text-gray-200 mb-4 flex items-center">
          <TrendingUp className="w-5 h-5 mr-2" />
          Upcoming Investor Payments (Next 60 Days)
        </h3>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
            <thead className="bg-gray-50 dark:bg-gray-700 dark:bg-gray-900">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 dark:text-gray-400 uppercase tracking-wider">Investor Name</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 dark:text-gray-400 uppercase tracking-wider">Due Date</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 dark:text-gray-400 uppercase tracking-wider">Amount</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 dark:text-gray-400 uppercase tracking-wider">Days Until Due</th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-gray-800 dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
              {investorPayments.length > 0 ? (
                investorPayments.map((payment, index) => {
                  const daysUntilDue = Math.ceil((new Date(payment.due_date).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));
                  return (
                    <tr key={index} className="hover:bg-gray-50 dark:hover:bg-gray-700 dark:bg-gray-700 dark:hover:bg-gray-700">
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white dark:text-gray-100">{payment.investor_name}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700 dark:text-gray-300 dark:text-gray-300">
                        {new Date(payment.due_date).toLocaleDateString('en-IN')}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700 dark:text-gray-300 dark:text-gray-300">
                        {payment.currency} {payment.amount.toLocaleString()}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                          daysUntilDue <= 7
                            ? 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-400'
                            : daysUntilDue <= 30
                            ? 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-400'
                            : 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-400'
                        }`}>
                          {daysUntilDue} days
                        </span>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={4} className="px-6 py-8 text-center text-sm text-gray-500 dark:text-gray-400 dark:text-gray-400">
                    No payments due in the next 60 days
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-white dark:bg-gray-800 dark:bg-gray-800 rounded-xl shadow-lg p-6 border border-gray-200 dark:border-gray-700 dark:border-gray-700">
        <h3 className="text-lg font-bold text-gray-800 dark:text-gray-100 dark:text-gray-200 mb-4">Pond Details</h3>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
            <thead className="bg-gray-50 dark:bg-gray-700 dark:bg-gray-900">
              <tr>
                <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 dark:text-gray-400 uppercase tracking-wider">Pond Name</th>
                <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 dark:text-gray-400 uppercase tracking-wider">Stocked Date</th>
                <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 dark:text-gray-400 uppercase tracking-wider">DOC</th>
                <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 dark:text-gray-400 uppercase tracking-wider">Biomass (kg)</th>
                <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 dark:text-gray-400 uppercase tracking-wider">Aerator (HP)</th>
                <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 dark:text-gray-400 uppercase tracking-wider">DO (ppm)</th>
                <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 dark:text-gray-400 uppercase tracking-wider">pH</th>
                <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 dark:text-gray-400 uppercase tracking-wider">Salinity (ppt)</th>
                <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 dark:text-gray-400 uppercase tracking-wider">Temp (°C)</th>
                <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 dark:text-gray-400 uppercase tracking-wider">Weight Gain</th>
                <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 dark:text-gray-400 uppercase tracking-wider">ABW (g)</th>
                <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 dark:text-gray-400 uppercase tracking-wider">Last Sample</th>
                <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 dark:text-gray-400 uppercase tracking-wider">Cumulative Feed</th>
                <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 dark:text-gray-400 uppercase tracking-wider">FCR</th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-gray-800 dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
              {pondData.map((pond) => (
                <tr key={pond.id} className="hover:bg-gray-50 dark:hover:bg-gray-700 dark:bg-gray-700 dark:hover:bg-gray-700">
                  <td className="px-3 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white dark:text-gray-100">{pond.name}</td>
                  <td className="px-3 py-4 whitespace-nowrap text-sm text-gray-700 dark:text-gray-300 dark:text-gray-300">
                    {pond.stocking_date ? new Date(pond.stocking_date).toLocaleDateString('en-IN') : '-'}
                  </td>
                  <td className="px-3 py-4 whitespace-nowrap text-sm text-gray-700 dark:text-gray-300 dark:text-gray-300">{pond.doc}</td>
                  <td className="px-3 py-4 whitespace-nowrap text-sm text-gray-700 dark:text-gray-300 dark:text-gray-300">{pond.biomass.toFixed(2)}</td>
                  <td className="px-3 py-4 whitespace-nowrap text-sm text-gray-700 dark:text-gray-300 dark:text-gray-300">{pond.aerator_capacity.toFixed(1)}</td>
                  <td className="px-3 py-4 whitespace-nowrap text-sm text-gray-700 dark:text-gray-300 dark:text-gray-300">{pond.do.toFixed(2)}</td>
                  <td className="px-3 py-4 whitespace-nowrap text-sm text-gray-700 dark:text-gray-300 dark:text-gray-300">{pond.ph.toFixed(2)}</td>
                  <td className="px-3 py-4 whitespace-nowrap text-sm text-gray-700 dark:text-gray-300 dark:text-gray-300">{pond.salinity.toFixed(2)}</td>
                  <td className="px-3 py-4 whitespace-nowrap text-sm text-gray-700 dark:text-gray-300 dark:text-gray-300">{pond.temperature.toFixed(1)}</td>
                  <td className="px-3 py-4 whitespace-nowrap text-sm text-gray-700 dark:text-gray-300 dark:text-gray-300">{pond.weight_gain.toFixed(2)}</td>
                  <td className="px-3 py-4 whitespace-nowrap text-sm text-gray-700 dark:text-gray-300 dark:text-gray-300">{pond.abw.toFixed(2)}</td>
                  <td className="px-3 py-4 whitespace-nowrap text-sm text-gray-700 dark:text-gray-300 dark:text-gray-300">
                    {pond.last_sample_date ? new Date(pond.last_sample_date).toLocaleDateString('en-IN') : '-'}
                  </td>
                  <td className="px-3 py-4 whitespace-nowrap text-sm text-gray-700 dark:text-gray-300 dark:text-gray-300">{pond.cumulative_feed.toFixed(2)}</td>
                  <td className="px-3 py-4 whitespace-nowrap text-sm text-gray-700 dark:text-gray-300 dark:text-gray-300">{pond.fcr.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-white dark:bg-gray-800 dark:bg-gray-800 rounded-xl shadow-lg p-6 border border-gray-200 dark:border-gray-700 dark:border-gray-700">
        <h3 className="text-lg font-bold text-gray-800 dark:text-gray-100 dark:text-gray-200 mb-4">Live Shrimp Growth Tracking (Day-wise) vs Standard Growth</h3>
        {growthData.length > 0 ? (
          <div className="h-96">
            <GrowthChart data={growthData} />

          </div>
        ) : (
          <div className="text-center py-8 text-gray-500 dark:text-gray-400 dark:text-gray-400">
            <AlertCircle className="w-12 h-12 mx-auto mb-2 opacity-50" />
            <p>No growth data available</p>
          </div>
        )}
      </div>

      <div className="bg-white dark:bg-gray-800 dark:bg-gray-800 rounded-xl shadow-lg p-6 border border-gray-200 dark:border-gray-700 dark:border-gray-700">
        <h3 className="text-lg font-bold text-gray-800 dark:text-gray-100 dark:text-gray-200 mb-4">Water Quality Monitoring (DO, pH, Temperature)</h3>
        {waterQualityData.length > 0 ? (
          <div className="h-96">
            <WaterQualityChart data={waterQualityData} />

          </div>
        ) : (
          <div className="text-center py-8 text-gray-500 dark:text-gray-400 dark:text-gray-400">
            <AlertCircle className="w-12 h-12 mx-auto mb-2 opacity-50" />
            <p>No water quality data available</p>
          </div>
        )}
      </div>
    </div>
  );
}

function GrowthChart({ data }: { data: GrowthData[] }) {
  if (data.length === 0) return null;

  const maxWeight = Math.max(...data.map((d) => Math.max(d.actualWeight, d.standardWeight)));
  const maxDay = Math.max(...data.map((d) => d.day));

  return (
    <div className="relative w-full h-full">
      <svg className="w-full h-full" viewBox="0 0 800 400" preserveAspectRatio="xMidYMid meet">
        <line x1="50" y1="350" x2="750" y2="350" stroke="#e5e7eb" strokeWidth="2" />
        <line x1="50" y1="50" x2="50" y2="350" stroke="#e5e7eb" strokeWidth="2" />

        <text x="400" y="390" textAnchor="middle" className="fill-gray-600 dark:fill-gray-400 text-sm">
          Day of Culture (DOC)
        </text>
        <text x="20" y="200" textAnchor="middle" transform="rotate(-90 20 200)" className="fill-gray-600 dark:fill-gray-400 text-sm">
          Weight (grams)
        </text>

        <polyline
          points={data.map((d) => {
            const x = 50 + (d.day / maxDay) * 700;
            const y = 350 - (d.actualWeight / maxWeight) * 300;
            return `${x},${y}`;
          }).join(' ')}
          fill="none"
          stroke="#3b82f6"
          strokeWidth="3"
        />

        <polyline
          points={data.map((d) => {
            const x = 50 + (d.day / maxDay) * 700;
            const y = 350 - (d.standardWeight / maxWeight) * 300;
            return `${x},${y}`;
          }).join(' ')}
          fill="none"
          stroke="#10b981"
          strokeWidth="2"
          strokeDasharray="5,5"
        />

        <circle cx="650" cy="30" r="5" fill="#3b82f6" />
        <text x="660" y="35" className="fill-gray-700 dark:fill-gray-300 text-sm">Actual Growth</text>

        <circle cx="650" cy="50" r="5" fill="#10b981" />
        <text x="660" y="55" className="fill-gray-700 dark:fill-gray-300 text-sm">Standard Growth</text>
      </svg>
    </div>
  );
}

function WaterQualityChart({ data }: { data: WaterQualityData[] }) {
  if (data.length === 0) return null;

  const recentData = data.slice(0, 20).reverse();
  const maxDO = Math.max(...recentData.map((d) => d.do), 10);
  const maxPH = 14;
  const maxTemp = Math.max(...recentData.map((d) => d.temperature), 35);

  return (
    <div className="relative w-full h-full">
      <svg className="w-full h-full" viewBox="0 0 800 400" preserveAspectRatio="xMidYMid meet">
        <line x1="50" y1="350" x2="750" y2="350" stroke="#e5e7eb" strokeWidth="2" />
        <line x1="50" y1="50" x2="50" y2="350" stroke="#e5e7eb" strokeWidth="2" />

        <text x="400" y="390" textAnchor="middle" className="fill-gray-600 dark:fill-gray-400 text-sm">
          Time
        </text>

        {recentData.map((d, i) => {
          const x = 50 + (i / (recentData.length - 1)) * 700;
          const doy = 350 - (d.do / maxDO) * 300;
          const phy = 350 - (d.ph / maxPH) * 300;
          const tempy = 350 - (d.temperature / maxTemp) * 300;

          return (
            <g key={i}>
              <circle cx={x} cy={doy} r="4" fill="#3b82f6" />
              <circle cx={x} cy={phy} r="4" fill="#10b981" />
              <circle cx={x} cy={tempy} r="4" fill="#f59e0b" />
            </g>
          );
        })}

        <circle cx="620" cy="30" r="5" fill="#3b82f6" />
        <text x="630" y="35" className="fill-gray-700 dark:fill-gray-300 text-sm">DO (ppm)</text>

        <circle cx="620" cy="50" r="5" fill="#10b981" />
        <text x="630" y="55" className="fill-gray-700 dark:fill-gray-300 text-sm">pH</text>

        <circle cx="620" cy="70" r="5" fill="#f59e0b" />
        <text x="630" y="75" className="fill-gray-700 dark:fill-gray-300 text-sm">Temperature (°C)</text>
      </svg>
    </div>
  );
}
