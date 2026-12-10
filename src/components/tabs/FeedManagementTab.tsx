import { useState, useEffect } from 'react';
import { Plus, CreditCard as Edit2, Save, X, Trash2 } from 'lucide-react';
import { apiClient } from '../../lib/api-client';
import { useAuth } from '../../contexts/AuthContext';

interface FeedRecord {
  id: string;
  feed_date: string;
  doc: number;
  feed_size: string;
  bw_feed_percent: number;
  time_7am: number;
  time_10am: number;
  time_1pm: number;
  time_4pm: number;
  total_feed: number;
  cumulative_feed: number;
  check_tray: boolean;
}

const FEED_SIZE_OPTIONS = ['1', '1+2', '2+1', '2', '2+3', '3+2', '3'];

const BASE_FEED_CHART: Record<number, number> = {
  1: 1.5, 2: 1.7, 3: 1.9, 4: 2.1, 5: 2.3,
  6: 2.5, 7: 2.7, 8: 3.0, 9: 3.3, 10: 3.6,
  11: 3.9, 12: 4.2, 13: 4.5, 14: 4.8, 15: 5.2,
  16: 5.6, 17: 6.0, 18: 6.4, 19: 6.8, 20: 7.2,
  21: 7.6, 22: 8.1, 23: 8.6, 24: 9.1, 25: 9.6,
  26: 10.1, 27: 10.6, 28: 11.1, 29: 11.6, 30: 12.1
};

const getDefaultFeedSize = (doc: number): string => {
  if (doc >= 1 && doc <= 7) return '1';
  if (doc >= 8 && doc <= 10) return '1+2';
  if (doc >= 11 && doc <= 13) return '2+1';
  if (doc >= 14 && doc <= 20) return '2';
  if (doc >= 21 && doc <= 23) return '2+3';
  if (doc >= 24 && doc <= 27) return '3+2';
  if (doc > 27) return '3';
  return '1';
};

const getDefaultBWFeedPercent = (doc: number): number => {
  if (doc >= 1 && doc <= 9) return 100;
  if (doc >= 10 && doc <= 14) return 12;
  if (doc >= 15 && doc <= 20) return 7;
  if (doc >= 21 && doc <= 30) return 4;
  return 0;
};

const isToday = (dateString: string): boolean => {
  const today = new Date();
  const recordDate = new Date(dateString);
  return today.toDateString() === recordDate.toDateString();
};

const isPastDate = (dateString: string): boolean => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const recordDate = new Date(dateString);
  recordDate.setHours(0, 0, 0, 0);
  return recordDate < today;
};

const hasMissingFeedingTimes = (record: FeedRecord): boolean => {
  return !record.time_7am || !record.time_10am || !record.time_1pm || !record.time_4pm;
};

interface FeedManagementTabProps {
  pondId: string;
  onFormChange?: (hasChanges: boolean) => void;
  onFormSaved?: () => void;
}

const getRowClassName = (record: FeedRecord): string => {
  const isTodayRow = isToday(record.feed_date);
  const isPast = isPastDate(record.feed_date);
  const hasMissing = hasMissingFeedingTimes(record);

  if (isTodayRow && hasMissing) {
    return 'bg-yellow-100 hover:bg-yellow-200';
  }
  if (isTodayRow) {
    return 'bg-green-50 hover:bg-green-100';
  }
  if (isPast && hasMissing) {
    return 'bg-red-50 hover:bg-red-100';
  }
  return 'hover:bg-gray-50';
};

const getCellClassName = (value: number, record: FeedRecord, isTimeField: boolean): string => {
  if (!isTimeField) return 'px-3 py-2 text-sm text-gray-900 border-r text-center';

  const isTodayRow = isToday(record.feed_date);
  const isPast = isPastDate(record.feed_date);
  const isMissing = !value;

  let className = 'px-3 py-2 text-sm border-r text-center';

  if (isMissing && (isTodayRow || isPast)) {
    className += ' bg-red-200 font-semibold text-red-900';
  } else {
    className += ' text-gray-900';
  }

  return className;
};

export const FeedManagementTab = ({ pondId, onFormChange, onFormSaved }: FeedManagementTabProps) => {
  const { user } = useAuth();
  const [records, setRecords] = useState<FeedRecord[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editData, setEditData] = useState<Partial<FeedRecord>>({});
  const [initialEditData, setInitialEditData] = useState<Partial<FeedRecord>>({});
  const [error, setError] = useState<string | null>(null);
  const [stockSize, setStockSize] = useState<number>(1);
  const [dateOfStocking, setDateOfStocking] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    feed_date: new Date().toISOString().split('T')[0],
    doc: '',
    feed_size: '',
    bw_feed_percent: '',
    time_7am: '',
    time_10am: '',
    time_1pm: '',
    time_4pm: '',
    check_tray: false,
  });
  const [initialFormData, setInitialFormData] = useState(formData);

  useEffect(() => {
    loadStockSize();
    loadRecords();
  }, [pondId]);

  useEffect(() => {
    if (!showForm && !editingId) {
      onFormChange?.(false);
      return;
    }

    if (showForm) {
      const hasChanges = JSON.stringify(formData) !== JSON.stringify(initialFormData);
      onFormChange?.(hasChanges);
    } else if (editingId) {
      const hasChanges = JSON.stringify(editData) !== JSON.stringify(initialEditData);
      onFormChange?.(hasChanges);
    }
  }, [formData, initialFormData, editData, initialEditData, showForm, editingId, onFormChange]);

  const loadStockSize = async () => {
    try {
      const data = await apiClient.seedSelections.listByPond(pondId);
      const records = Array.isArray(data) ? data : [];
      const latest = records.sort((a: any, b: any) =>
        new Date(b.date_of_stocking || 0).getTime() - new Date(a.date_of_stocking || 0).getTime()
      )[0];

      if (latest?.total_pl_stocked) {
        setStockSize(latest.total_pl_stocked);
      }
      if (latest?.date_of_stocking) {
        setDateOfStocking(latest.date_of_stocking);
      }
    } catch (error) {
      console.error('Error loading stock size:', error);
    }
  };

  const calculateDOC = (feedDate: string): number => {
    if (!dateOfStocking) return 0;

    const stockingDate = new Date(dateOfStocking);
    const currentFeedDate = new Date(feedDate);

    const diffTime = currentFeedDate.getTime() - stockingDate.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    return diffDays > 0 ? diffDays : 0;
  };

  const updateDOCOnFormChange = (feedDate: string) => {
    const doc = calculateDOC(feedDate);
    const feedSize = getDefaultFeedSize(doc);
    const bwFeedPercent = getDefaultBWFeedPercent(doc);
    setFormData(prev => ({
      ...prev,
      doc: doc.toString(),
      feed_size: feedSize,
      bw_feed_percent: bwFeedPercent.toString()
    }));
  };

  const getErrorMessage = (error: any): string => {
    if (error?.message?.includes('feed_management_pond_date_check_tray_unique')) {
      return 'A record with this date and check tray status already exists. You can only have one regular record and one check tray record per date.';
    }
    if (error?.code === '23505') {
      return 'A duplicate record already exists. Please check your data.';
    }
    return error?.message || 'An unexpected error occurred. Please try again.';
  };

  const loadRecords = async () => {
    try {
      setError(null);
      const data = await apiClient.feedManagement.listByPond(pondId);
      const sorted = (Array.isArray(data) ? data : []).sort(
        (a: any, b: any) => (a.doc || 0) - (b.doc || 0)
      );

      const recordsWithCumulative = calculateCumulativeFeed(sorted);
      setRecords(recordsWithCumulative);
    } catch (error: any) {
      console.error('Error loading records:', error);
      setError(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  const calculateCumulativeFeed = (recordsList: FeedRecord[]) => {
    let cumulative = 0;
    return recordsList.map(record => {
      if (record.check_tray) {
        cumulative -= record.total_feed;
      } else {
        cumulative += record.total_feed;
      }
      return { ...record, cumulative_feed: cumulative };
    });
  };

  const calculateTotals = (
    time7: string | number,
    time10: string | number,
    time1: string | number,
    time4: string | number,
    doc?: string | number,
    isCheckTray?: boolean
  ) => {
    
    const docNum = typeof doc === 'string' ? parseInt(doc) : doc;
    if (docNum && docNum >= 1 && docNum <= 30 && !isCheckTray) {
      const baseFeed = BASE_FEED_CHART[docNum] || 0;
      return baseFeed * stockSize;
    }

    
    const t7 = typeof time7 === 'string' ? (time7 ? parseFloat(time7) : 0) : time7;
    const t10 = typeof time10 === 'string' ? (time10 ? parseFloat(time10) : 0) : time10;
    const t1 = typeof time1 === 'string' ? (time1 ? parseFloat(time1) : 0) : time1;
    const t4 = typeof time4 === 'string' ? (time4 ? parseFloat(time4) : 0) : time4;
    return t7 + t10 + t1 + t4;
  };

  const getCalculatedTotalFeed = () => {
    return calculateTotals(
      formData.time_7am,
      formData.time_10am,
      formData.time_1pm,
      formData.time_4pm,
      formData.doc,
      formData.check_tray
    );
  };

  const recalculateAllCumulative = async () => {
    try {
      const data = await apiClient.feedManagement.listByPond(pondId);
      const sorted = (Array.isArray(data) ? data : []).sort(
        (a: any, b: any) => (a.doc || 0) - (b.doc || 0)
      );

      const recordsWithCumulative = calculateCumulativeFeed(sorted);

      for (const record of recordsWithCumulative) {
        await apiClient.feedManagement.update(record.id, {
          cumulative_feed: record.cumulative_feed,
        });
      }

      loadRecords();
    } catch (error) {
      console.error('Error recalculating cumulative:', error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setError(null);
      const totalFeed = calculateTotals(
        formData.time_7am,
        formData.time_10am,
        formData.time_1pm,
        formData.time_4pm,
        formData.doc,
        formData.check_tray
      );

      await apiClient.feedManagement.create({
        pond_id: pondId,
        feed_date: formData.feed_date,
        doc: formData.doc ? parseInt(formData.doc) : 0,
        feed_size: formData.feed_size,
        bw_feed_percent: formData.bw_feed_percent ? parseFloat(formData.bw_feed_percent) : 0,
        time_7am: formData.time_7am ? parseFloat(formData.time_7am) : 0,
        time_10am: formData.time_10am ? parseFloat(formData.time_10am) : 0,
        time_1pm: formData.time_1pm ? parseFloat(formData.time_1pm) : 0,
        time_4pm: formData.time_4pm ? parseFloat(formData.time_4pm) : 0,
        total_feed: totalFeed,
        cumulative_feed: 0,
        check_tray: formData.check_tray,
        created_by: user?.id,
      });

      const resetData = {
        feed_date: new Date().toISOString().split('T')[0],
        doc: '',
        feed_size: '',
        bw_feed_percent: '',
        time_7am: '',
        time_10am: '',
        time_1pm: '',
        time_4pm: '',
        check_tray: false,
      };
      setFormData(resetData);
      setInitialFormData(resetData);
      setShowForm(false);
      onFormSaved?.();

      await recalculateAllCumulative();
    } catch (error: any) {
      console.error('Error adding record:', error);
      setError(getErrorMessage(error));
    }
  };

  const handleEdit = (record: FeedRecord) => {
    const recordCopy = { ...record };
    setEditingId(record.id);
    setEditData(recordCopy);
    setInitialEditData(recordCopy);
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditData({});
    setInitialEditData({});
    onFormSaved?.();
  };

  const handleSaveEdit = async () => {
    if (!editingId) return;
    try {
      setError(null);
      const totalFeed = calculateTotals(
        editData.time_7am || 0,
        editData.time_10am || 0,
        editData.time_1pm || 0,
        editData.time_4pm || 0,
        editData.doc,
        editData.check_tray
      );

      await apiClient.feedManagement.update(editingId, {
        feed_date: editData.feed_date,
        doc: editData.doc,
        feed_size: editData.feed_size,
        bw_feed_percent: editData.bw_feed_percent,
        time_7am: editData.time_7am,
        time_10am: editData.time_10am,
        time_1pm: editData.time_1pm,
        time_4pm: editData.time_4pm,
        total_feed: totalFeed,
        check_tray: editData.check_tray,
      });

      setEditingId(null);
      setEditData({});
      setInitialEditData({});
      onFormSaved?.();

      await recalculateAllCumulative();
    } catch (error: any) {
      console.error('Error updating record:', error);
      setError(getErrorMessage(error));
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this record?')) return;
    try {
      setError(null);
      await apiClient.feedManagement.delete(id);

      await recalculateAllCumulative();
    } catch (error: any) {
      console.error('Error deleting record:', error);
      setError(getErrorMessage(error));
    }
  };

  if (loading) return <div className="text-center py-8">Loading...</div>;

  return (
    <div>
      {error && (
        <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4 flex items-start justify-between">
          <div className="flex items-start space-x-3">
            <div className="flex-shrink-0">
              <svg className="w-5 h-5 text-red-600 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
              </svg>
            </div>
            <div>
              <h4 className="text-sm font-semibold text-red-800">Error</h4>
              <p className="text-sm text-red-700 mt-1">{error}</p>
            </div>
          </div>
          <button
            onClick={() => setError(null)}
            className="flex-shrink-0 text-red-600 hover:text-red-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      )}

      <div className="flex justify-between items-center mb-6">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Feed Management Records</h3>
        {!dateOfStocking && (
          <div className="text-sm text-red-600 bg-red-50 px-4 py-2 rounded-lg">
            Please add Date of Stocking in Seed Selection tab first
          </div>
        )}
        <button
          onClick={() => {
            if (!showForm) {
              updateDOCOnFormChange(formData.feed_date);
              setInitialFormData({ ...formData });
            } else {
              const resetData = {
                feed_date: new Date().toISOString().split('T')[0],
                doc: '',
                feed_size: '',
                bw_feed_percent: '',
                time_7am: '',
                time_10am: '',
                time_1pm: '',
                time_4pm: '',
                check_tray: false,
              };
              setFormData(resetData);
              setInitialFormData(resetData);
              onFormSaved?.();
            }
            setShowForm(!showForm);
          }}
          className="flex items-center space-x-2 bg-primary-900 text-white px-4 py-2 rounded-lg hover:bg-primary-800 transition-colors"
          disabled={!dateOfStocking}
        >
          <Plus className="w-4 h-4" />
          <span>{showForm ? 'Cancel' : 'Add Record'}</span>
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="bg-gray-50 dark:bg-gray-700 p-6 rounded-lg mb-6 border border-gray-200 dark:border-gray-700">
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4 mb-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Date</label>
              <input
                type="date"
                value={formData.feed_date}
                onChange={(e) => {
                  const newDate = e.target.value;
                  setFormData({
                    ...formData,
                    feed_date: newDate
                  });
                  updateDOCOnFormChange(newDate);
                }}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                DOC
                <span className="ml-2 text-xs text-gray-500 dark:text-gray-400">(Calculated from Date of Stocking)</span>
              </label>
              <input
                type="number"
                value={formData.doc}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-100 dark:bg-gray-600 cursor-not-allowed"
                placeholder="0"
                disabled
                readOnly
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Feed Size</label>
              <select
                value={formData.feed_size}
                onChange={(e) => setFormData({ ...formData, feed_size: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
              >
                <option value="">Select Feed Size</option>
                {FEED_SIZE_OPTIONS.map(size => (
                  <option key={size} value={size}>{size}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                % BW Feed
                <span className="ml-2 text-xs text-gray-500 dark:text-gray-400">(Auto-populated)</span>
              </label>
              <input
                type="number"
                step="0.1"
                value={formData.bw_feed_percent}
                onChange={(e) => setFormData({ ...formData, bw_feed_percent: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                placeholder="0.0"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">7:00 AM (kg)</label>
              <input
                type="number"
                step="0.01"
                value={formData.time_7am}
                onChange={(e) => setFormData({ ...formData, time_7am: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">10:00 AM (kg)</label>
              <input
                type="number"
                step="0.01"
                value={formData.time_10am}
                onChange={(e) => setFormData({ ...formData, time_10am: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">1:00 PM (kg)</label>
              <input
                type="number"
                step="0.01"
                value={formData.time_1pm}
                onChange={(e) => setFormData({ ...formData, time_1pm: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">4:00 PM (kg)</label>
              <input
                type="number"
                step="0.01"
                value={formData.time_4pm}
                onChange={(e) => setFormData({ ...formData, time_4pm: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
              />
            </div>
            <div className="flex items-center mt-6">
              <input
                type="checkbox"
                id="check_tray_form"
                checked={formData.check_tray}
                onChange={(e) => {
                  const isCheckTray = e.target.checked;
                  setFormData({ ...formData, check_tray: isCheckTray });
                }}
                className="w-4 h-4 text-primary-900 border-gray-300 rounded focus:ring-primary-500"
              />
              <label htmlFor="check_tray_form" className="ml-2 text-sm font-medium text-gray-700 dark:text-gray-300">
                Check Tray
              </label>
            </div>
          </div>

          {formData.doc && (
            <div className="mb-4 p-4 bg-primary-50 border border-primary-200 rounded-lg">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-primary-900">
                    {parseInt(formData.doc) >= 1 && parseInt(formData.doc) <= 30 && !formData.check_tray
                      ? 'Auto-calculated Total Feed (from base chart)'
                      : 'Calculated Total Feed'}
                  </p>
                  <p className="text-xs text-primary-700 mt-1">
                    {parseInt(formData.doc) >= 1 && parseInt(formData.doc) <= 30 && !formData.check_tray
                      ? `DOC ${formData.doc}: Base ${BASE_FEED_CHART[parseInt(formData.doc)] || 0} kg × ${stockSize} lakh = ${getCalculatedTotalFeed().toFixed(2)} kg`
                      : 'Sum of all feeding times'}
                  </p>
                </div>
                <div className="text-2xl font-bold text-primary-900">
                  {getCalculatedTotalFeed().toFixed(2)} kg
                </div>
              </div>
            </div>
          )}

          <button
            type="submit"
            className="bg-primary-900 text-white px-6 py-2 rounded-lg hover:bg-primary-800 transition-colors"
          >
            Save Record
          </button>
        </form>
      )}

      {records.length === 0 ? (
        <div className="text-center py-12 bg-gray-50 dark:bg-gray-700 rounded-lg">
          <p className="text-gray-600 dark:text-gray-300">No feed management records yet</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg">
            <thead className="bg-gray-50 dark:bg-gray-700">
              <tr>
                <th className="px-3 py-3 text-left text-xs font-medium text-gray-700 dark:text-gray-300 uppercase tracking-wider border-r">Date</th>
                <th className="px-3 py-3 text-left text-xs font-medium text-gray-700 dark:text-gray-300 uppercase tracking-wider border-r">DOC</th>
                <th className="px-3 py-3 text-left text-xs font-medium text-gray-700 dark:text-gray-300 uppercase tracking-wider border-r">Feed Size</th>
                <th className="px-3 py-3 text-left text-xs font-medium text-gray-700 dark:text-gray-300 uppercase tracking-wider border-r">% BW Feed</th>
                <th colSpan={4} className="px-3 py-2 text-center text-xs font-medium text-gray-700 dark:text-gray-300 uppercase tracking-wider border-r border-b">Time</th>
                <th className="px-3 py-3 text-left text-xs font-medium text-gray-700 dark:text-gray-300 uppercase tracking-wider border-r">Total Feed</th>
                <th className="px-3 py-3 text-left text-xs font-medium text-gray-700 dark:text-gray-300 uppercase tracking-wider border-r">Cumulative Feed</th>
                <th className="px-3 py-3 text-center text-xs font-medium text-gray-700 dark:text-gray-300 uppercase tracking-wider border-r">Check Tray</th>
                <th className="px-3 py-3 text-center text-xs font-medium text-gray-700 dark:text-gray-300 uppercase tracking-wider">Actions</th>
              </tr>
              <tr className="bg-gray-50 dark:bg-gray-700 border-t">
                <th colSpan={4}></th>
                <th className="px-3 py-2 text-center text-xs font-medium text-gray-600 dark:text-gray-300 border-r">7:00 AM</th>
                <th className="px-3 py-2 text-center text-xs font-medium text-gray-600 dark:text-gray-300 border-r">10:00 AM</th>
                <th className="px-3 py-2 text-center text-xs font-medium text-gray-600 dark:text-gray-300 border-r">1:00 PM</th>
                <th className="px-3 py-2 text-center text-xs font-medium text-gray-600 dark:text-gray-300 border-r">4:00 PM</th>
                <th colSpan={4}></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {records.map((record) => (
                <tr key={record.id} className={getRowClassName(record)}>
                  {editingId === record.id ? (
                    <>
                      <td className="px-3 py-2 border-r">
                        <input
                          type="date"
                          value={editData.feed_date || ''}
                          onChange={(e) => {
                            const newDate = e.target.value;
                            const doc = calculateDOC(newDate);
                            const feedSize = getDefaultFeedSize(doc);
                            const bwFeedPercent = getDefaultBWFeedPercent(doc);
                            setEditData({
                              ...editData,
                              feed_date: newDate,
                              doc,
                              feed_size: feedSize,
                              bw_feed_percent: bwFeedPercent
                            });
                          }}
                          className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                        />
                      </td>
                      <td className="px-3 py-2 border-r">
                        <input
                          type="number"
                          value={editData.doc ?? ''}
                          className="w-16 px-2 py-1 border border-gray-300 rounded text-sm bg-gray-100 cursor-not-allowed"
                          disabled
                          readOnly
                        />
                      </td>
                      <td className="px-3 py-2 border-r">
                        <select
                          value={editData.feed_size || ''}
                          onChange={(e) => setEditData({ ...editData, feed_size: e.target.value })}
                          className="w-20 px-2 py-1 border border-gray-300 rounded text-sm"
                        >
                          <option value="">Select</option>
                          {FEED_SIZE_OPTIONS.map(size => (
                            <option key={size} value={size}>{size}</option>
                          ))}
                        </select>
                      </td>
                      <td className="px-3 py-2 border-r">
                        <input
                          type="number"
                          step="0.1"
                          value={editData.bw_feed_percent ?? ''}
                          onChange={(e) => setEditData({ ...editData, bw_feed_percent: e.target.value ? parseFloat(e.target.value) : 0 })}
                          className="w-16 px-2 py-1 border border-gray-300 rounded text-sm"
                        />
                      </td>
                      <td className="px-3 py-2 border-r">
                        <input
                          type="number"
                          step="0.01"
                          value={editData.time_7am ?? ''}
                          onChange={(e) => setEditData({ ...editData, time_7am: e.target.value ? parseFloat(e.target.value) : 0 })}
                          className="w-20 px-2 py-1 border border-gray-300 rounded text-sm"
                        />
                      </td>
                      <td className="px-3 py-2 border-r">
                        <input
                          type="number"
                          step="0.01"
                          value={editData.time_10am ?? ''}
                          onChange={(e) => setEditData({ ...editData, time_10am: e.target.value ? parseFloat(e.target.value) : 0 })}
                          className="w-20 px-2 py-1 border border-gray-300 rounded text-sm"
                        />
                      </td>
                      <td className="px-3 py-2 border-r">
                        <input
                          type="number"
                          step="0.01"
                          value={editData.time_1pm ?? ''}
                          onChange={(e) => setEditData({ ...editData, time_1pm: e.target.value ? parseFloat(e.target.value) : 0 })}
                          className="w-20 px-2 py-1 border border-gray-300 rounded text-sm"
                        />
                      </td>
                      <td className="px-3 py-2 border-r">
                        <input
                          type="number"
                          step="0.01"
                          value={editData.time_4pm ?? ''}
                          onChange={(e) => setEditData({ ...editData, time_4pm: e.target.value ? parseFloat(e.target.value) : 0 })}
                          className="w-20 px-2 py-1 border border-gray-300 rounded text-sm"
                        />
                      </td>
                      <td className="px-3 py-2 text-sm border-r">
                        <div className="flex flex-col">
                          <span className="font-medium text-gray-900 dark:text-white">
                            {calculateTotals(editData.time_7am || 0, editData.time_10am || 0, editData.time_1pm || 0, editData.time_4pm || 0, editData.doc, editData.check_tray).toFixed(2)}
                          </span>
                          {editData.doc && editData.doc >= 1 && editData.doc <= 30 && !editData.check_tray && (
                            <span className="text-xs text-primary-900">Auto-calc</span>
                          )}
                        </div>
                      </td>
                      <td className="px-3 py-2 text-sm text-gray-900 dark:text-white border-r">
                        {record.cumulative_feed.toFixed(2)}
                      </td>
                      <td className="px-3 py-2 border-r text-center">
                        <input
                          type="checkbox"
                          checked={editData.check_tray ?? false}
                          onChange={(e) => setEditData({ ...editData, check_tray: e.target.checked })}
                          className="w-4 h-4 text-primary-900 border-gray-300 rounded focus:ring-primary-500"
                        />
                      </td>
                      <td className="px-3 py-2">
                        <div className="flex items-center justify-center space-x-2">
                          <button
                            onClick={handleSaveEdit}
                            className="text-green-600 hover:text-green-700"
                            title="Save"
                          >
                            <Save className="w-4 h-4" />
                          </button>
                          <button
                            onClick={handleCancelEdit}
                            className="text-gray-600 dark:text-gray-300 hover:text-gray-700 dark:text-gray-300"
                            title="Cancel"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </>
                  ) : (
                    <>
                      <td className="px-3 py-2 text-sm text-gray-900 dark:text-white border-r">
                        {new Date(record.feed_date).toLocaleDateString('en-IN')}
                      </td>
                      <td className="px-3 py-2 text-sm text-gray-900 dark:text-white border-r">
                        {record.doc}
                      </td>
                      <td className="px-3 py-2 text-sm text-gray-900 dark:text-white border-r">
                        {record.feed_size || '-'}
                      </td>
                      <td className="px-3 py-2 text-sm text-gray-900 dark:text-white border-r">
                        {record.bw_feed_percent || '-'}
                      </td>
                      <td className={getCellClassName(record.time_7am, record, true)}>
                        {record.time_7am || '-'}
                      </td>
                      <td className={getCellClassName(record.time_10am, record, true)}>
                        {record.time_10am || '-'}
                      </td>
                      <td className={getCellClassName(record.time_1pm, record, true)}>
                        {record.time_1pm || '-'}
                      </td>
                      <td className={getCellClassName(record.time_4pm, record, true)}>
                        {record.time_4pm || '-'}
                      </td>
                      <td className="px-3 py-2 text-sm border-r">
                        <div className="flex flex-col">
                          <span className="font-medium text-gray-900 dark:text-white">
                            {record.total_feed.toFixed(2)}
                          </span>
                          {record.doc >= 1 && record.doc <= 30 && !record.check_tray && (
                            <span className="text-xs text-primary-900">Auto-calc</span>
                          )}
                        </div>
                      </td>
                      <td className="px-3 py-2 text-sm font-medium text-gray-900 dark:text-white border-r">
                        {record.cumulative_feed.toFixed(2)}
                      </td>
                      <td className="px-3 py-2 border-r text-center">
                        <input
                          type="checkbox"
                          checked={record.check_tray}
                          disabled
                          className="w-4 h-4 text-primary-900 border-gray-300 rounded"
                        />
                      </td>
                      <td className="px-3 py-2">
                        <div className="flex items-center justify-center space-x-2">
                          <button
                            onClick={() => handleEdit(record)}
                            className="text-primary-900 hover:text-primary-800"
                            title="Edit"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(record.id)}
                            className="text-red-600 hover:text-red-700"
                            title="Delete"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
