import { useState, useEffect } from 'react';
import { TrendingUp, IndianRupee, Activity, Eye, X } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { apiClient } from '../../lib/api-client';

interface Investment {
  id: string;
  pond_id: string;
  amount: number;
  currency: string;
  investment_date: string;
  share_percentage: number;
  status: string;
  pond_name?: string;
  pond_area?: number;
  pond_status?: string;
  lock_down_period?: string;
  culture?: string;
  culture_days?: number;
  total_culture_per_year?: number;
  current_culture?: string;
  returns_collection_term?: number;
  first_term_return_date?: string;
  second_term_return_date?: string;
  third_term_return_date?: string;
  fourth_term_return_date?: string;
  fifth_term_return_date?: string;
  sixth_term_return_date?: string;
  investment_maturity_date?: string;
}

interface SamplingData {
  doc: number;
  average_body_weight: number;
  sampling_date: string;
}

export const InvestorDashboard = () => {
  const { user } = useAuth();
  const [investments, setInvestments] = useState<Investment[]>([]);
  const [investorInfo, setInvestorInfo] = useState<any>(null);
  const [samplingData, setSamplingData] = useState<SamplingData[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedPond, setSelectedPond] = useState<string | null>(null);

  useEffect(() => {
    fetchInvestorData();
  }, [user]);

  const fetchInvestorData = async () => {
    try {
      const [investorsData, pondsData] = await Promise.all([
        apiClient.investors.list().catch(() => []),
        apiClient.ponds.list().catch(() => []),
      ]);

      const investorsList = Array.isArray(investorsData)
        ? investorsData
        : Array.isArray((investorsData as any)?.investors)
          ? (investorsData as any).investors
          : [];
      const pondsList = Array.isArray(pondsData) ? pondsData : [];

      const investorData =
        investorsList.find((inv: any) => inv.user_id === user?.id) ||
        investorsList.find((inv: any) => inv.email === user?.email || inv.contact_email === user?.email) ||
        null;

      setInvestorInfo(investorData);

      if (investorData) {
        const investmentData = await apiClient.investments.list(investorData.id).catch(() => []);
        const investmentsList = Array.isArray(investmentData)
          ? investmentData
          : Array.isArray((investmentData as any)?.investments)
            ? (investmentData as any).investments
            : [];

        const pondMap = new Map(pondsList.map((p: any) => [p.id, p]));

        const formattedData = investmentsList
          .sort((a: any, b: any) =>
            new Date(b.investment_date).getTime() - new Date(a.investment_date).getTime()
          )
          .map((inv: any) => {
            const pond = pondMap.get(inv.pond_id);
            return {
              ...inv,
              pond_name: inv.pond_name || inv.ponds?.name || pond?.name,
              pond_area: inv.pond_area || inv.ponds?.area_hectares || pond?.area_hectares,
              pond_status: inv.pond_status || inv.ponds?.status || pond?.status,
            };
          });

        setInvestments(formattedData);

        const pondIds = [...new Set(formattedData.map((inv: Investment) => inv.pond_id).filter(Boolean))];
        if (pondIds.length > 0) {
          const samplingLists = await Promise.all(
            pondIds.map((pondId) => apiClient.sampling.listByPond(pondId).catch(() => []))
          );
          const samplingRecords = samplingLists
            .flatMap((list) => (Array.isArray(list) ? list : []))
            .filter((s: any) => (s.average_body_weight ?? s.final_abw) != null)
            .map((s: any) => ({
              doc: s.doc ?? s.culture_days ?? 0,
              average_body_weight: s.average_body_weight ?? s.final_abw ?? 0,
              sampling_date: s.sampling_date || s.date_of_sampling,
            }))
            .sort((a: SamplingData, b: SamplingData) => a.doc - b.doc);

          setSamplingData(samplingRecords);
        }
      }
    } catch (error: any) {
      console.error('Error fetching investor data:', error.message);
    } finally {
      setLoading(false);
    }
  };

  const getTotalInvestment = () => {
    return investments
      .filter((inv) => inv.status === 'active')
      .reduce((sum, inv) => sum + Number(inv.amount), 0);
  };

  const getActivePonds = () => {
    return new Set(investments.filter((inv) => inv.status === 'active').map((inv) => inv.pond_id)).size;
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString('en-IN');
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">Loading your investments...</div>
      </div>
    );
  }

  if (!investorInfo) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <p className="text-gray-600 text-lg">You are not registered as an investor.</p>
          <p className="text-gray-500 mt-2">Please contact an administrator to set up your investor profile.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Investment Dashboard</h2>
        <p className="text-gray-600 dark:text-gray-300 mt-1">Monitor your pond investments and performance</p>
      </div>

      <div className="bg-gradient-to-br from-primary-500 to-primary-600 rounded-xl p-6 text-white">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-primary-100 text-sm">Welcome back,</p>
            <p className="text-2xl font-bold mt-1">{investorInfo.name}</p>
            <p className="text-primary-100 text-sm mt-1">{investorInfo.email}</p>
          </div>
          <div className="bg-white bg-opacity-20 p-4 rounded-lg">
            <Activity className="w-10 h-10" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 dark:text-gray-300 text-sm">Total Investment</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white mt-2">
                ₹{getTotalInvestment().toLocaleString()}
              </p>
            </div>
            <div className="bg-green-100 dark:bg-green-900/30 p-3 rounded-lg">
              <IndianRupee className="w-6 h-6 text-green-600 dark:text-green-400" />
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 dark:text-gray-300 text-sm">Active Ponds</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white mt-2">{getActivePonds()}</p>
            </div>
            <div className="bg-primary-100 dark:bg-primary-900/30 p-3 rounded-lg">
              <Activity className="w-6 h-6 text-primary-600 dark:text-primary-400" />
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 dark:text-gray-300 text-sm">Total Investments</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white mt-2">{investments.length}</p>
            </div>
            <div className="bg-orange-100 dark:bg-orange-900/30 p-3 rounded-lg">
              <TrendingUp className="w-6 h-6 text-orange-600 dark:text-orange-400" />
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-6">
          <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">Current Culture Shrimp Growth</h3>
          <ShrimpGrowthChart data={samplingData} />

        </div>

        <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-6">
          <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">Returns</h3>
          <ReturnsChart />
        </div>
      </div>

      <div className="space-y-4">
        <h3 className="text-xl font-bold text-gray-900 dark:text-white">Investment Details per Pond</h3>
        {investments.length === 0 ? (
          <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-8 text-center text-gray-500 dark:text-gray-400">
            No investments found
          </div>
        ) : (
          <>
            {investments.map((investment) => (
              <div key={investment.id} className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-6">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h4 className="text-lg font-bold text-gray-900 dark:text-white">{investment.pond_name}</h4>
                    <span
                      className={`inline-block mt-1 px-2 py-1 text-xs font-medium rounded-full ${
                        investment.status === 'active'
                          ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-400'
                          : investment.status === 'completed'
                          ? 'bg-primary-100 dark:bg-primary-900/30 text-primary-800 dark:text-primary-400'
                          : 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-300'
                      }`}
                    >
                      {investment.status}
                    </span>
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-bold text-gray-900 dark:text-white">
                      {investment.currency} {Number(investment.amount).toLocaleString()}
                    </p>
                    <p className="text-sm text-gray-600 dark:text-gray-300">Share: {investment.share_percentage}%</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400 uppercase">Investment Date</p>
                    <p className="text-sm font-medium text-gray-900 dark:text-gray-100">{formatDate(investment.investment_date)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400 uppercase">Lock Down Period</p>
                    <p className="text-sm font-medium text-gray-900 dark:text-gray-100">{investment.lock_down_period || '-'}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400 uppercase">Culture</p>
                    <p className="text-sm font-medium text-gray-900 dark:text-gray-100">{investment.culture || '-'}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400 uppercase">Culture Days</p>
                    <p className="text-sm font-medium text-gray-900 dark:text-gray-100">{investment.culture_days || '-'}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400 uppercase">Total Culture/Year</p>
                    <p className="text-sm font-medium text-gray-900 dark:text-gray-100">{investment.total_culture_per_year || '-'}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400 uppercase">Current Culture</p>
                    <p className="text-sm font-medium text-gray-900 dark:text-gray-100">{investment.current_culture || '-'}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400 uppercase">Returns/Year</p>
                    <p className="text-sm font-medium text-gray-900 dark:text-gray-100">{investment.returns_collection_term || '-'}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400 uppercase">Investment Maturity</p>
                    <p className="text-sm font-medium text-gray-900 dark:text-gray-100">{formatDate(investment.investment_maturity_date)}</p>
                  </div>
                </div>

                {investment.first_term_return_date && (
                  <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
                    <p className="text-xs text-gray-500 dark:text-gray-400 uppercase mb-2">Return Schedule</p>
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
                      {[
                        { label: 'Term 1', date: investment.first_term_return_date },
                        { label: 'Term 2', date: investment.second_term_return_date },
                        { label: 'Term 3', date: investment.third_term_return_date },
                        { label: 'Term 4', date: investment.fourth_term_return_date },
                        { label: 'Term 5', date: investment.fifth_term_return_date },
                        { label: 'Term 6', date: investment.sixth_term_return_date },
                      ].map((term, idx) => (
                        <div key={idx} className="bg-gray-50 dark:bg-gray-700 rounded p-2">
                          <p className="text-xs font-medium text-gray-700 dark:text-gray-300">{term.label}</p>
                          <p className="text-xs text-gray-600 dark:text-gray-400">{formatDate(term.date)}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </>
        )}
      </div>
    </div>
  );
};

const ShrimpGrowthChart = ({ data }: { data: SamplingData[] }) => {
  const width = 500;
  const height = 300;
  const padding = 40;

  if (!data || data.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 text-gray-500 dark:text-gray-400">
        No sampling data available
      </div>
    );
  }

  const growthData = data.map((sample) => ({
    day: sample.doc,
    weight: sample.average_body_weight,
  }));

  const maxDay = Math.max(...growthData.map((d) => d.day));
  const maxWeight = Math.max(...growthData.map((d) => d.weight));
  const xAxisMax = Math.ceil(maxDay / 30) * 30 || 30;
  const yAxisMax = Math.ceil(maxWeight / 10) * 10 || 10;

  const xScale = (day: number) => padding + ((day / xAxisMax) * (width - 2 * padding));
  const yScale = (weight: number) => height - padding - ((weight / yAxisMax) * (height - 2 * padding));

  const pathData = growthData
    .map((point, i) => {
      const x = xScale(point.day);
      const y = yScale(point.weight);
      return i === 0 ? `M ${x} ${y}` : `L ${x} ${y}`;
    })
    .join(' ');

  const xTicks = Array.from({ length: 5 }, (_, i) => (xAxisMax / 4) * i);
  const yTicks = Array.from({ length: 6 }, (_, i) => (yAxisMax / 5) * i);

  return (
    <div className="w-full">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto">
        <line
          x1={padding}
          y1={height - padding}
          x2={width - padding}
          y2={height - padding}
          stroke="#e5e7eb"
          strokeWidth="2"
        />
        <line
          x1={padding}
          y1={padding}
          x2={padding}
          y2={height - padding}
          stroke="#e5e7eb"
          strokeWidth="2"
        />

        {xTicks.map((day) => (
          <g key={day}>
            <line
              x1={xScale(day)}
              y1={height - padding}
              x2={xScale(day)}
              y2={height - padding + 5}
              stroke="#9ca3af"
              strokeWidth="1"
            />
            <text
              x={xScale(day)}
              y={height - padding + 20}
              textAnchor="middle"
              fontSize="12"
              fill="#6b7280"
            >
              {Math.round(day)}
            </text>
          </g>
        ))}

        {yTicks.map((weight) => (
          <g key={weight}>
            <line
              x1={padding - 5}
              y1={yScale(weight)}
              x2={padding}
              y2={yScale(weight)}
              stroke="#9ca3af"
              strokeWidth="1"
            />
            <text
              x={padding - 10}
              y={yScale(weight)}
              textAnchor="end"
              fontSize="12"
              fill="#6b7280"
              dominantBaseline="middle"
            >
              {Math.round(weight)}
            </text>
          </g>
        ))}

        <path
          d={pathData}
          fill="none"
          stroke="#3b82f6"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {growthData.map((point, i) => (
          <circle
            key={i}
            cx={xScale(point.day)}
            cy={yScale(point.weight)}
            r="4"
            fill="#3b82f6"
          />
        ))}

        <text
          x={width / 2}
          y={height - 5}
          textAnchor="middle"
          fontSize="14"
          fill="#374151"
          fontWeight="500"
        >
          Days of Culture (DOC)
        </text>
        <text
          x={15}
          y={height / 2}
          textAnchor="middle"
          fontSize="14"
          fill="#374151"
          fontWeight="500"
          transform={`rotate(-90, 15, ${height / 2})`}
        >
          Weight (grams)
        </text>
      </svg>
    </div>
  );
};

const ReturnsChart = () => {
  const width = 500;
  const height = 300;
  const padding = 40;
  const barWidth = 50;

  const returnsData = [
    { term: 'Term 1', percentage: 5 },
    { term: 'Term 2', percentage: 8 },
    { term: 'Term 3', percentage: 12 },
    { term: 'Term 4', percentage: 18 },
    { term: 'Term 5', percentage: 25 },
    { term: 'Term 6', percentage: 32 },
  ];

  const xScale = (index: number) =>
    padding + (index * (width - 2 * padding)) / returnsData.length + barWidth / 2;
  const yScale = (percentage: number) =>
    height - padding - ((percentage / 40) * (height - 2 * padding));

  return (
    <div className="w-full">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto">
        <line
          x1={padding}
          y1={height - padding}
          x2={width - padding}
          y2={height - padding}
          stroke="#e5e7eb"
          strokeWidth="2"
        />
        <line
          x1={padding}
          y1={padding}
          x2={padding}
          y2={height - padding}
          stroke="#e5e7eb"
          strokeWidth="2"
        />

        {[0, 10, 20, 30, 40].map((percentage) => (
          <g key={percentage}>
            <line
              x1={padding - 5}
              y1={yScale(percentage)}
              x2={padding}
              y2={yScale(percentage)}
              stroke="#9ca3af"
              strokeWidth="1"
            />
            <text
              x={padding - 10}
              y={yScale(percentage)}
              textAnchor="end"
              fontSize="12"
              fill="#6b7280"
              dominantBaseline="middle"
            >
              {percentage}%
            </text>
          </g>
        ))}

        {returnsData.map((data, i) => {
          const x = xScale(i) - barWidth / 2;
          const y = yScale(data.percentage);
          const barHeight = height - padding - y;

          return (
            <g key={i}>
              <rect
                x={x}
                y={y}
                width={barWidth}
                height={barHeight}
                fill="#10b981"
                rx="4"
              />
              <text
                x={xScale(i)}
                y={y - 8}
                textAnchor="middle"
                fontSize="12"
                fill="#059669"
                fontWeight="600"
              >
                {data.percentage}%
              </text>
              <text
                x={xScale(i)}
                y={height - padding + 20}
                textAnchor="middle"
                fontSize="12"
                fill="#6b7280"
              >
                {data.term.replace('Term ', 'T')}
              </text>
            </g>
          );
        })}

        <text
          x={width / 2}
          y={height - 5}
          textAnchor="middle"
          fontSize="14"
          fill="#374151"
          fontWeight="500"
        >
          Return Terms
        </text>
        <text
          x={15}
          y={height / 2}
          textAnchor="middle"
          fontSize="14"
          fill="#374151"
          fontWeight="500"
          transform={`rotate(-90, 15, ${height / 2})`}
        >
          Returns (%)
        </text>
      </svg>
    </div>
  );
};
