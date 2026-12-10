import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { apiClient } from '../lib/api-client';
import { LogOut, Plus, User, Bell } from 'lucide-react';
import { Sidebar } from './Sidebar';
import { PondList } from './PondList';
import { PondDetails } from './PondDetails';
import { AddPondModal } from './AddPondModal';
import { EditPondModal } from './EditPondModal';
import { Reports } from './Reports';
import { AlertManagement } from './AlertManagement';
import { TaskManagement } from './TaskManagement';
import { Profile } from './Profile';
import { RoleManagement } from './admin/RoleManagement';
import { UserManagement } from './admin/UserManagement';
import { EmployeeManagement } from './admin/EmployeeManagement';
import AuditLog from './admin/AuditLog';
import AdminDashboard from './admin/AdminDashboard';
import { InvestorManagement } from './investors/InvestorManagement';
import { InvestmentTracking } from './investors/InvestmentTracking';
import { InvestorDashboard } from './investors/InvestorDashboard';
import { InvestmentMapping } from './investors/InvestmentMapping';
import { FinancialDashboard } from './financial/FinancialDashboard';
import { IncomeManagement } from './financial/IncomeManagement';
import { ExpenseManagement } from './financial/ExpenseManagement';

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

interface UserProfile {
  full_name: string;
  role_id: string;
  is_admin: boolean;
  role_details?: {
    name: string;
    permissions: any;
  };
}

export const Dashboard = () => {
  const { signOut, user } = useAuth();
  const [activeView, setActiveView] = useState('ponds');
  const [ponds, setPonds] = useState<Pond[]>([]);
  const [selectedPond, setSelectedPond] = useState<Pond | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingPond, setEditingPond] = useState<Pond | null>(null);
  const [loading, setLoading] = useState(true);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [alertCount, setAlertCount] = useState(0);

  useEffect(() => {
    loadPonds();
    loadUserProfile();
    loadAlertCount();
  }, [user]);

  useEffect(() => {
    if (userProfile) {
      if (userProfile.is_admin) {
        setActiveView('admin-dashboard');
      } else if (userProfile.role_details?.name === 'Investor') {
        setActiveView('investor-dashboard');
      }
    }
  }, [userProfile]);

  useEffect(() => {
    if (activeView === 'alerts') {
      loadAlertCount();
    }
  }, [activeView]);

  const loadUserProfile = async () => {
    if (!user) return;
    try {
      const data = await apiClient.users.get(user.id);
      setUserProfile(data);
    } catch (error) {
      console.error('Error loading user profile:', error);
    }
  };

  const loadAlertCount = async () => {
    if (!user) return;
    try {
      const count = await apiClient.alerts.count();
      setAlertCount(count || 0);
    } catch (error) {
      console.error('Error loading alert count:', error);
    }
  };

  const loadPonds = async () => {
    try {
      const data = await apiClient.ponds.list();
      setPonds(data);
    } catch (error) {
      console.error('Error loading ponds:', error);
    } finally {
      setLoading(false);
    }
  };

  const handlePondAdded = () => {
    loadPonds();
    setShowAddModal(false);
  };

  const handlePondUpdated = () => {
    loadPonds();
    setEditingPond(null);
    setSelectedPond(null);
  };

  const handleNavigate = (view: string) => {
    setActiveView(view);
    setSelectedPond(null);
  };

  const renderContent = () => {
    if (activeView === 'ponds') {
      if (selectedPond) {
        return (
          <PondDetails
            pond={selectedPond}
            onBack={() => setSelectedPond(null)}
            onEdit={setEditingPond}
            onUpdate={loadPonds}
          />

        );
      }

      return (
        <>
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold bg-gradient-to-r from-slate-800 to-slate-600 bg-clip-text text-transparent">My Ponds</h2>
            <button
              onClick={() => setShowAddModal(true)}
              className="flex items-center space-x-2 bg-gradient-to-r from-primary-500 to-primary-900 text-white px-4 py-2 rounded-xl hover:shadow-lg hover:shadow-primary-500/50 transition-all font-semibold"
            >
              <Plus className="w-5 h-5" />
              <span>Add Pond</span>
            </button>
          </div>

          {loading ? (
            <div className="text-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-900 mx-auto"></div>
            </div>
          ) : (
            <PondList
              ponds={ponds}
              onSelectPond={setSelectedPond}
              onEditPond={setEditingPond}
              onUpdate={loadPonds}
            />

          )}
        </>
      );
    }

    if (activeView === 'reports') {
      return <Reports />;
    }

    if (activeView === 'alerts') {
      return <AlertManagement onAlertUpdate={loadAlertCount} />;

    }

    if (activeView === 'tasks') {
      return <TaskManagement />;
    }

    if (activeView === 'profile') {
      return <Profile />;
    }

    if (activeView === 'admin-dashboard') {
      return <AdminDashboard />;
    }

    if (activeView === 'roles') {
      return <RoleManagement />;
    }

    if (activeView === 'users') {
      return <UserManagement />;
    }

    if (activeView === 'employees') {
      return <EmployeeManagement />;
    }

    if (activeView === 'investors') {
      return <InvestorManagement />;
    }

    if (activeView === 'investments') {
      return <InvestmentTracking />;
    }

    if (activeView === 'investment-mapping') {
      return <InvestmentMapping />;
    }

    if (activeView === 'investor-dashboard') {
      return <InvestorDashboard />;
    }

    if (activeView === 'financial-dashboard') {
      return <FinancialDashboard />;
    }

    if (activeView === 'income') {
      return <IncomeManagement />;
    }

    if (activeView === 'expenses') {
      return <ExpenseManagement />;
    }

    if (activeView === 'audit-log') {
      return <AuditLog />;
    }

    return null;
  };

  const isAdmin = userProfile?.is_admin;
  const isInvestorRole = userProfile?.role_details?.name === 'Investor';

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-50 dark:from-gray-900 dark:via-gray-900 dark:to-gray-800 flex overflow-x-hidden">
      <Sidebar
        activeView={activeView}
        onNavigate={handleNavigate}
        isAdmin={isAdmin}
        isInvestor={isInvestorRole}
        rolePermissions={userProfile?.role_details?.permissions}
      />

      <div className="flex-1 flex flex-col lg:ml-72 min-w-0">
        <nav className="bg-white/80 dark:bg-gray-900/80 backdrop-blur-md shadow-sm border-b border-gray-200/50 dark:border-gray-700/50 sticky top-0 z-30">
          <div className="px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between items-center h-16">
              <div className="lg:ml-16 flex items-center space-x-4">
                <h1 className="text-xl font-bold bg-gradient-to-r from-slate-800 to-slate-600 dark:from-slate-200 dark:to-slate-400 bg-clip-text text-transparent hidden sm:block">
                  {activeView === 'ponds' && 'Pond Management'}
                  {activeView === 'alerts' && 'Alerts'}
                  {activeView === 'tasks' && 'Tasks'}
                  {activeView === 'reports' && 'Reports & Analytics'}
                  {activeView === 'profile' && 'Profile Settings'}
                  {activeView === 'admin-dashboard' && 'Admin Dashboard'}
                  {activeView === 'roles' && 'Role Management'}
                  {activeView === 'users' && 'User Management'}
                  {activeView === 'employees' && 'Employee Management'}
                  {activeView === 'investors' && 'Register Client'}
                  {activeView === 'investments' && 'Investment Tracking'}
                  {activeView === 'investment-mapping' && 'Investment Mapping'}
                  {activeView === 'investor-dashboard' && 'Investment Dashboard'}
                  {activeView === 'financial-dashboard' && 'Financial Dashboard'}
                  {activeView === 'income' && 'Income Management'}
                  {activeView === 'expenses' && 'Expense Management'}
                  {activeView === 'audit-log' && 'Audit Log'}
                </h1>
              </div>
              <div className="flex items-center space-x-4">
                <button
                  onClick={() => handleNavigate('alerts')}
                  className="relative p-2 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-gray-800 rounded-lg transition-colors"
                  title="Alerts"
                >
                  <Bell className="w-5 h-5" />
                  {alertCount > 0 && (
                    <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center shadow-lg">
                      {alertCount > 9 ? '9+' : alertCount}
                    </span>
                  )}
                </button>
{userProfile && (
                  <button
                    onClick={() => handleNavigate('profile')}
                    className="hidden sm:flex items-center space-x-2 text-sm text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-gray-800 px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-gray-700 transition-colors"
                  >
                    <User className="w-4 h-4" />
                    <span className="font-medium">{userProfile.full_name}</span>
                    {isAdmin && (
                      <span className="ml-2 px-2 py-1 bg-gradient-to-r from-primary-500 to-primary-900 text-white rounded-md text-xs font-semibold shadow-sm">
                        Admin
                      </span>
                    )}
                    {isInvestorRole && (
                      <span className="ml-2 px-2 py-1 bg-gradient-to-r from-green-500 to-emerald-600 text-white rounded-md text-xs font-semibold shadow-sm">
                        Investor
                      </span>
                    )}
                  </button>
                )}
                <button
                  onClick={signOut}
                  className="flex items-center space-x-2 px-4 py-2 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-gray-800 rounded-lg transition-colors font-medium"
                >
                  <LogOut className="w-4 h-4" />
                  <span className="hidden sm:inline">Sign Out</span>
                </button>
              </div>
            </div>
          </div>
        </nav>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          {renderContent()}
        </main>
      </div>

      {showAddModal && (
        <AddPondModal
          onClose={() => setShowAddModal(false)}
          onSuccess={handlePondAdded}
        />

      )}

      {editingPond && (
        <EditPondModal
          pond={editingPond}
          onClose={() => setEditingPond(null)}
          onSuccess={handlePondUpdated}
        />

      )}
    </div>
  );
};
