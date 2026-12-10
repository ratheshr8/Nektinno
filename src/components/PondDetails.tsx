import { useState, useEffect, useRef } from 'react';
import { ArrowLeft, Droplet, Beaker, Activity, Leaf, ClipboardList, TestTube, Pizza, MessageSquare, CreditCard as Edit2, Users, Briefcase, CheckCircle2, IndianRupee, AlertTriangle } from 'lucide-react';
import { PondPrepTab } from './tabs/PondPrepTab';
import { WaterPrepTab } from './tabs/WaterPrepTab';
import { PLSurvivalTab } from './tabs/PLSurvivalTab';
import { SeedSelectionTab } from './tabs/SeedSelectionTab';
import { SamplingTab } from './tabs/SamplingTab';
import { WaterQualityTab } from './tabs/WaterQualityTab';
import { FeedManagementTab } from './tabs/FeedManagementTab';
import { RecommendationsTab } from './tabs/RecommendationsTab';
import { OpexTab } from './tabs/OpexTab';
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

interface PondDetailsProps {
  pond: Pond;
  onBack: () => void;
  onEdit: (pond: Pond) => void;
  onUpdate: () => void;
}

type TabType = 'pond_prep' | 'water_prep' | 'pl_survival' | 'seed_selection' | 'sampling' | 'water_quality' | 'feed' | 'opex' | 'recommendations';

const tabs = [
  { id: 'pond_prep' as TabType, name: 'Pond Prep', icon: Droplet },
  { id: 'water_prep' as TabType, name: 'Water Prep', icon: Beaker },
  { id: 'pl_survival' as TabType, name: 'PL Survival', icon: Activity },
  { id: 'seed_selection' as TabType, name: 'Seed Selection', icon: Leaf },
  { id: 'sampling' as TabType, name: 'Sampling', icon: ClipboardList },
  { id: 'water_quality' as TabType, name: 'Water Quality', icon: TestTube },
  { id: 'feed' as TabType, name: 'Feed Management', icon: Pizza },
  { id: 'opex' as TabType, name: 'OPEX', icon: IndianRupee },
  { id: 'recommendations' as TabType, name: 'Recommendations', icon: MessageSquare },
];

export const PondDetails = ({ pond, onBack, onEdit, onUpdate }: PondDetailsProps) => {
  const [activeTab, setActiveTab] = useState<TabType>('pond_prep');
  const [isPondPrepCompleted, setIsPondPrepCompleted] = useState(false);
  const [isWaterPrepCompleted, setIsWaterPrepCompleted] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [pendingTab, setPendingTab] = useState<TabType | null>(null);
  const confirmNavigationRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const initializeTab = async () => {
      await checkPondPrepStatus();
      await checkWaterPrepStatus();
      setIsInitialized(true);
    };
    initializeTab();
  }, [pond.id]);

  useEffect(() => {
    if (isInitialized) {
      const orderedTabs = getOrderedTabs();
      if (orderedTabs.length > 0) {
        setActiveTab(orderedTabs[0].id);
      }
    }
  }, [isInitialized, isPondPrepCompleted, isWaterPrepCompleted]);

  const checkPondPrepStatus = async () => {
    try {
      const data = await apiClient.pondPrep.listByPond(pond.id);
      const latest = Array.isArray(data) && data.length > 0 ? data[0] : null;
      setIsPondPrepCompleted(latest?.tilling_done || false);
    } catch (error) {
      console.error('Error checking pond prep status:', error);
    }
  };

  const checkWaterPrepStatus = async () => {
    try {
      const data = await apiClient.waterPrep.listByPond(pond.id);
      const latest = Array.isArray(data) && data.length > 0 ? data[0] : null;
      setIsWaterPrepCompleted(latest?.water_prep_done || false);
    } catch (error) {
      console.error('Error checking water prep status:', error);
    }
  };

  const handleTabSwitch = (tabId: TabType) => {
    if (hasUnsavedChanges) {
      setPendingTab(tabId);
      setShowConfirmDialog(true);
    } else {
      setActiveTab(tabId);
      setHasUnsavedChanges(false);
    }
  };

  const handleConfirmDiscard = () => {
    if (pendingTab) {
      setActiveTab(pendingTab);
      setHasUnsavedChanges(false);
      setPendingTab(null);
    }
    setShowConfirmDialog(false);
  };

  const handleCancelDiscard = () => {
    setPendingTab(null);
    setShowConfirmDialog(false);
  };

  const handleFormChange = (hasChanges: boolean) => {
    setHasUnsavedChanges(hasChanges);
  };

  const handleFormSaved = () => {
    setHasUnsavedChanges(false);
  };

  const getOrderedTabs = () => {
    const completedTabs = [];
    const pendingTabs = [];

    tabs.forEach((tab) => {
      if (tab.id === 'pond_prep' && isPondPrepCompleted) {
        completedTabs.push(tab);
      } else if (tab.id === 'water_prep' && isWaterPrepCompleted) {
        completedTabs.push(tab);
      } else {
        pendingTabs.push(tab);
      }
    });

    return [...pendingTabs, ...completedTabs];
  };

  const orderedTabs = getOrderedTabs();

  const renderTabContent = () => {
    switch (activeTab) {
      case 'pond_prep':
        return <PondPrepTab pondId={pond.id} onUpdate={checkPondPrepStatus} onFormChange={handleFormChange} onFormSaved={handleFormSaved} />;

      case 'water_prep':
        return <WaterPrepTab pondId={pond.id} onUpdate={checkWaterPrepStatus} onFormChange={handleFormChange} onFormSaved={handleFormSaved} />;

      case 'pl_survival':
        return <PLSurvivalTab pondId={pond.id} onFormChange={handleFormChange} onFormSaved={handleFormSaved} />;

      case 'seed_selection':
        return <SeedSelectionTab pondId={pond.id} onFormChange={handleFormChange} onFormSaved={handleFormSaved} />;

      case 'sampling':
        return <SamplingTab pondId={pond.id} onFormChange={handleFormChange} onFormSaved={handleFormSaved} />;

      case 'water_quality':
        return <WaterQualityTab pondId={pond.id} onFormChange={handleFormChange} onFormSaved={handleFormSaved} />;

      case 'feed':
        return <FeedManagementTab pondId={pond.id} onFormChange={handleFormChange} onFormSaved={handleFormSaved} />;

      case 'opex':
        return <OpexTab pondId={pond.id} onFormChange={handleFormChange} onFormSaved={handleFormSaved} />;

      case 'recommendations':
        return <RecommendationsTab pondId={pond.id} onFormChange={handleFormChange} onFormSaved={handleFormSaved} />;

      default:
        return null;
    }
  };

  return (
    <div>
      <button
        onClick={onBack}
        className="flex items-center space-x-2 text-gray-600 dark:text-gray-300 dark:text-gray-400 hover:text-gray-900 dark:text-white dark:hover:text-white mb-6 transition-colors"
      >
        <ArrowLeft className="w-5 h-5" />
        <span>Back to Ponds</span>
      </button>

      <div className="bg-white dark:bg-gray-800 dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 dark:border-gray-700 p-6 mb-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white dark:text-white mb-2">{pond.name}</h1>
            <div className="flex items-center space-x-4 text-sm text-gray-600 dark:text-gray-300 dark:text-gray-400">
              <span>{pond.location || 'No location'}</span>
              <span>•</span>
              <span className="capitalize">{pond.status}</span>
              <span>•</span>
              <div className="flex items-center space-x-1 text-gray-700 dark:text-gray-300 dark:text-gray-300">
                <Users className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
                <span className="font-medium">Investor:</span>
                <span>{pond.investor_name || 'Not assigned'}</span>
              </div>
              <span>•</span>
              <div className="flex items-center space-x-1 text-gray-700 dark:text-gray-300 dark:text-gray-300">
                <Briefcase className="w-4 h-4 text-primary-600 dark:text-primary-400" />
                <span className="font-medium">Executive:</span>
                <span>{pond.executive_name || 'Not assigned'}</span>
              </div>
            </div>
          </div>
          <button
            onClick={() => onEdit(pond)}
            className="flex items-center space-x-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
          >
            <Edit2 className="w-4 h-4" />
            <span>Edit Pond</span>
          </button>
        </div>
      </div>

      <div className="bg-white dark:bg-gray-800 dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 dark:border-gray-700 overflow-hidden">
        <div className="border-b border-gray-200 dark:border-gray-700 dark:border-gray-700 overflow-x-auto">
          <nav className="flex space-x-1 p-2">
            {orderedTabs.map((tab) => {
              const Icon = tab.icon;
              const isCompleted =
                (tab.id === 'pond_prep' && isPondPrepCompleted) ||
                (tab.id === 'water_prep' && isWaterPrepCompleted);
              return (
                <button
                  key={tab.id}
                  onClick={() => handleTabSwitch(tab.id)}
                  className={`flex items-center space-x-2 px-4 py-3 rounded-lg font-medium transition-colors whitespace-nowrap ${
                    activeTab === tab.id
                      ? isCompleted
                        ? 'bg-green-50 dark:bg-green-900/30 text-green-700 dark:text-green-300 border border-green-200 dark:border-green-800'
                        : 'bg-primary-50 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 border border-primary-200 dark:border-primary-800'
                      : isCompleted
                      ? 'text-green-700 dark:text-green-300 hover:text-green-900 dark:hover:text-green-200 hover:bg-green-50 dark:hover:bg-green-900/20 bg-green-50/50 dark:bg-green-900/10'
                      : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-50 dark:hover:bg-gray-700'
                  }`}
                >
                  {isCompleted ? (
                    <CheckCircle2 className="w-4 h-4" />
                  ) : (
                    <Icon className="w-4 h-4" />
                  )}
                  <span className="text-sm">{tab.name}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-6">
          {renderTabContent()}
        </div>
      </div>

      {showConfirmDialog && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl p-6 max-w-md w-full mx-4">
            <div className="flex items-start space-x-4">
              <div className="flex-shrink-0">
                <AlertTriangle className="w-6 h-6 text-yellow-600" />
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                  Unsaved Changes
                </h3>
                <p className="text-gray-600 dark:text-gray-300 mb-6">
                  You have unsaved changes in this form. If you switch tabs now, your changes will be lost. Are you sure you want to discard your changes?
                </p>
                <div className="flex space-x-3 justify-end">
                  <button
                    onClick={handleCancelDiscard}
                    className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors font-medium"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleConfirmDiscard}
                    className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-medium"
                  >
                    Discard Changes
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
