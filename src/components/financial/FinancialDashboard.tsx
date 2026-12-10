import { useState, useEffect } from 'react';
import { DollarSign, TrendingUp, TrendingDown, ArrowUpRight, ArrowDownRight, Users } from 'lucide-react';
import { apiClient } from '../../lib/api-client';

interface FinancialStats {
  totalIncome: number;
  totalExpenses: number;
  netProfit: number;
  monthlyIncome: number;
  monthlyExpenses: number;
  totalInvestments: number;
}

interface RecentTransaction {
  id: string;
  date: string;
  category: string;
  amount: number;
  description: string;
  type: 'income' | 'expense';
  pond_name?: string;
}

export const FinancialDashboard = () => {
  const [stats, setStats] = useState<FinancialStats>({
    totalIncome: 0,
    totalExpenses: 0,
    netProfit: 0,
    monthlyIncome: 0,
    monthlyExpenses: 0,
    totalInvestments: 0,
  });
  const [recentTransactions, setRecentTransactions] = useState<RecentTransaction[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchFinancialData();
  }, []);

  const fetchFinancialData = async () => {
    try {
      const currentDate = new Date();
      const firstDayOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1)
        .toISOString()
        .split('T')[0];

      const [allIncome, allExpenses, investments] = await Promise.all([
        apiClient.financial.income.list(),
        apiClient.financial.expenses.list(),
        apiClient.investments.list('').catch(() => []), 
      ]);

      const totalIncome = allIncome?.reduce((sum: number, item: any) => sum + Number(item.amount), 0) || 0;
      const totalExpenses = allExpenses?.reduce((sum: number, item: any) => sum + Number(item.amount), 0) || 0;
      
      const monthlyIncome = allIncome?.filter((item: any) => item.date >= firstDayOfMonth)
        .reduce((sum: number, item: any) => sum + Number(item.amount), 0) || 0;
      const monthlyExpenses = allExpenses?.filter((item: any) => item.date >= firstDayOfMonth)
        .reduce((sum: number, item: any) => sum + Number(item.amount), 0) || 0;
      
      const totalInvestments = Array.isArray(investments) 
        ? investments.filter((item: any) => item.status === 'active')
          .reduce((sum: number, item: any) => sum + Number(item.amount || 0), 0) 
        : 0;

      setStats({
        totalIncome,
        totalExpenses,
        netProfit: totalIncome - totalExpenses,
        monthlyIncome,
        monthlyExpenses,
        totalInvestments,
      });

      const incomeTransactions: RecentTransaction[] = (allIncome || [])
        .sort((a: any, b: any) => new Date(b.date).getTime() - new Date(a.date).getTime())
        .slice(0, 5)
        .map((item: any) => ({
          id: item.id,
          date: item.date,
          category: item.category,
          amount: item.amount,
          description: item.description,
          type: 'income' as const,
          pond_name: item.pond_name,
        }));

      const expenseTransactions: RecentTransaction[] = (allExpenses || [])
        .sort((a: any, b: any) => new Date(b.date).getTime() - new Date(a.date).getTime())
        .slice(0, 5)
        .map((item: any) => ({
          id: item.id,
          date: item.date,
          category: item.category,
          amount: item.amount,
          description: item.description,
          type: 'expense' as const,
          pond_name: item.pond_name,
        }));

      const allTransactions = [...incomeTransactions, ...expenseTransactions].sort(
        (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
      );

      setRecentTransactions(allTransactions.slice(0, 10));
    } catch (error: any) {
      console.error('Error fetching financial data:', error.message);
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount: number) => {
    return `₹${amount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500 dark:text-gray-400">Loading financial data...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Financial Dashboard</h2>
        <p className="text-gray-600 dark:text-gray-300 mt-1">Overview of income, expenses, and profitability</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <div className="bg-gradient-to-br from-amber-500 to-amber-600 rounded-xl p-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-amber-100 text-sm">Total Investments</p>
              <p className="text-2xl font-bold mt-1">{formatCurrency(stats.totalInvestments)}</p>
            </div>
            <Users className="w-10 h-10 text-amber-200 opacity-50" />
          </div>
        </div>

        <div className="bg-gradient-to-br from-primary-500 to-primary-600 rounded-xl p-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-primary-100 text-sm">Total Income</p>
              <p className="text-2xl font-bold mt-1">{formatCurrency(stats.totalIncome)}</p>
            </div>
            <TrendingUp className="w-10 h-10 text-primary-200 opacity-50" />
          </div>
        </div>

        <div className="bg-gradient-to-br from-red-500 to-red-600 rounded-xl p-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-red-100 text-sm">Total Expenses</p>
              <p className="text-2xl font-bold mt-1">{formatCurrency(stats.totalExpenses)}</p>
            </div>
            <TrendingDown className="w-10 h-10 text-red-200 opacity-50" />
          </div>
        </div>

        <div className={`bg-gradient-to-br ${stats.netProfit >= 0 ? 'from-green-500 to-green-600' : 'from-orange-500 to-orange-600'} rounded-xl p-6 text-white`}>
          <div className="flex items-center justify-between">
            <div>
              <p className={`${stats.netProfit >= 0 ? 'text-green-100' : 'text-orange-100'} text-sm`}>Net Profit</p>
              <p className="text-2xl font-bold mt-1">{formatCurrency(stats.netProfit)}</p>
            </div>
            <DollarSign className={`w-10 h-10 ${stats.netProfit >= 0 ? 'text-green-200' : 'text-orange-200'} opacity-50`} />

          </div>
        </div>

        <div className="bg-gradient-to-br from-teal-500 to-teal-600 rounded-xl p-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-teal-100 text-sm">Monthly Income</p>
              <p className="text-2xl font-bold mt-1">{formatCurrency(stats.monthlyIncome)}</p>
            </div>
            <ArrowUpRight className="w-10 h-10 text-teal-200 opacity-50" />
          </div>
        </div>

        <div className="bg-gradient-to-br from-pink-500 to-pink-600 rounded-xl p-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-pink-100 text-sm">Monthly Expenses</p>
              <p className="text-2xl font-bold mt-1">{formatCurrency(stats.monthlyExpenses)}</p>
            </div>
            <ArrowDownRight className="w-10 h-10 text-pink-200 opacity-50" />
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-6">
        <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">Recent Transactions</h3>
        {recentTransactions.length === 0 ? (
          <div className="text-center py-12 text-gray-500 dark:text-gray-400">
            No transactions recorded yet
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-200 dark:border-gray-700">
                  <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700 dark:text-gray-300">Date</th>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700 dark:text-gray-300">Type</th>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700 dark:text-gray-300">Category</th>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700 dark:text-gray-300">Description</th>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700 dark:text-gray-300">Pond</th>
                  <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700 dark:text-gray-300">Amount</th>
                </tr>
              </thead>
              <tbody>
                {recentTransactions.map((transaction) => (
                  <tr key={transaction.id} className="border-b border-gray-100 hover:bg-gray-50 dark:hover:bg-gray-700 dark:bg-gray-700">
                    <td className="py-3 px-4 text-sm text-gray-900 dark:text-white">{formatDate(transaction.date)}</td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-block px-2 py-1 text-xs font-medium rounded-full ${
                          transaction.type === 'income'
                            ? 'bg-green-100 text-green-800'
                            : 'bg-red-100 text-red-800'
                        }`}
                      >
                        {transaction.type === 'income' ? 'Income' : 'Expense'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-sm text-gray-900 dark:text-white">{transaction.category}</td>
                    <td className="py-3 px-4 text-sm text-gray-600 dark:text-gray-300">{transaction.description || '-'}</td>
                    <td className="py-3 px-4 text-sm text-gray-600 dark:text-gray-300">{transaction.pond_name || 'General'}</td>
                    <td className={`py-3 px-4 text-sm text-right font-semibold ${
                      transaction.type === 'income' ? 'text-green-600' : 'text-red-600'
                    }`}>
                      {transaction.type === 'income' ? '+' : '-'}{formatCurrency(transaction.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
