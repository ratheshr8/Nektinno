import { useState } from 'react';
import { Waves, Users, Briefcase, Shield, BarChart3, Menu, X, ChevronDown, TrendingUp, IndianRupee, Bell, CheckSquare, User, Wallet, Activity } from 'lucide-react';

interface SidebarProps {
  activeView: string;
  onNavigate: (view: string) => void;
  isAdmin: boolean;
  isInvestor?: boolean;
  rolePermissions?: any;
}

export const Sidebar = ({ activeView, onNavigate, isAdmin, isInvestor = false, rolePermissions }: SidebarProps) => {
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [adminMenuOpen, setAdminMenuOpen] = useState(false);
  const [investorMenuOpen, setInvestorMenuOpen] = useState(false);
  const [financialMenuOpen, setFinancialMenuOpen] = useState(false);

  const allowedMenuItems = rolePermissions?.menu_items || [];

  const isMenuAllowed = (menuId: string) => {
    if (!rolePermissions || !allowedMenuItems.length) return true;
    return allowedMenuItems.includes(menuId);
  };

  const menuItems = [
    { id: 'ponds', label: 'My Ponds', icon: Waves, admin: false },
    { id: 'alerts', label: 'Alerts', icon: Bell, admin: false },
    { id: 'tasks', label: 'Tasks', icon: CheckSquare, admin: false },
    { id: 'reports', label: 'Reports', icon: BarChart3, admin: false },
    { id: 'profile', label: 'Profile', icon: User, admin: false },
  ];

  const adminMenuItems = [
    { id: 'roles', label: 'Role Management', icon: Shield },
    { id: 'users', label: 'User Management', icon: Users },
    { id: 'employees', label: 'Employee Management', icon: Briefcase },
    { id: 'audit-log', label: 'Audit Log', icon: Activity },
  ];

  const investorMenuItems = [
    { id: 'investors', label: 'Register Client', icon: Users },
    { id: 'investments', label: 'Investment Tracking', icon: IndianRupee },
    { id: 'investment-mapping', label: 'Pond Mapping', icon: Waves },
  ];

  const financialMenuItems = [
    { id: 'financial-dashboard', label: 'Dashboard', icon: BarChart3 },
    { id: 'income', label: 'Income', icon: TrendingUp },
    { id: 'expenses', label: 'Expenses', icon: IndianRupee },
  ];

  const handleNavigate = (view: string) => {
    onNavigate(view);
    setIsMobileOpen(false);
  };

  const investorMenuItemsForInvestor = [
    { id: 'investor-dashboard', label: 'Dashboard', icon: BarChart3 },
    { id: 'alerts', label: 'Alerts', icon: Bell },
    { id: 'profile', label: 'Profile', icon: User },
  ];

  const NavItems = () => {
    const filteredMenuItems = menuItems.filter(item => isMenuAllowed(item.id));
    const filteredAdminMenuItems = adminMenuItems.filter(item => isMenuAllowed(item.id));
    const filteredInvestorMenuItems = investorMenuItems.filter(item => isMenuAllowed(item.id));
    const filteredFinancialMenuItems = financialMenuItems.filter(item => isMenuAllowed(item.id));
    const filteredInvestorMenuItemsForInvestor = investorMenuItemsForInvestor.filter(item => isMenuAllowed(item.id));

    return (
      <>
        {isInvestor ? (
          filteredInvestorMenuItemsForInvestor.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => handleNavigate(item.id)}
                className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl transition-all ${
                  activeView === item.id
                    ? 'bg-gradient-to-r from-primary-500 to-primary-900 text-white shadow-lg shadow-primary-500/30 dark:shadow-primary-500/40'
                    : 'text-slate-300 dark:text-gray-300 hover:bg-slate-700/50 dark:hover:bg-gray-800/50 hover:text-white'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="font-medium">{item.label}</span>
              </button>
            );
          })
        ) : (
          <>
            {isMenuAllowed('admin-dashboard') && (
              <button
                onClick={() => handleNavigate('admin-dashboard')}
                className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl transition-all ${
                  activeView === 'admin-dashboard'
                    ? 'bg-gradient-to-r from-primary-500 to-primary-900 text-white shadow-lg shadow-primary-500/30 dark:shadow-primary-500/40'
                    : 'text-slate-300 dark:text-gray-300 hover:bg-slate-700/50 dark:hover:bg-gray-800/50 hover:text-white'
                }`}
              >
                <BarChart3 className="w-5 h-5" />
                <span className="font-medium">Admin Dashboard</span>
              </button>
            )}

            {filteredMenuItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  onClick={() => handleNavigate(item.id)}
                  className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl transition-all ${
                    activeView === item.id
                      ? 'bg-gradient-to-r from-primary-500 to-primary-900 text-white shadow-lg shadow-primary-500/30 dark:shadow-primary-500/40'
                      : 'text-slate-300 dark:text-gray-300 hover:bg-slate-700/50 dark:hover:bg-gray-800/50 hover:text-white'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  <span className="font-medium">{item.label}</span>
                </button>
              );
            })}
          </>
        )}

        {isAdmin && !isInvestor && filteredAdminMenuItems.length > 0 && (
          <div>
            <button
              onClick={() => setAdminMenuOpen(!adminMenuOpen)}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-xl transition-all ${
                filteredAdminMenuItems.some(item => item.id === activeView)
                  ? 'bg-slate-700/50 dark:bg-gray-800/50 text-white'
                  : 'text-slate-300 dark:text-gray-300 hover:bg-slate-700/50 dark:hover:bg-gray-800/50 hover:text-white'
              }`}
            >
              <div className="flex items-center space-x-3">
                <Shield className="w-5 h-5" />
                <span className="font-medium">Administration</span>
              </div>
              <ChevronDown className={`w-4 h-4 transition-transform ${adminMenuOpen ? 'rotate-180' : ''}`} />

            </button>

            {adminMenuOpen && (
              <div className="ml-4 mt-1 space-y-1">
                {filteredAdminMenuItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      onClick={() => handleNavigate(item.id)}
                      className={`w-full flex items-center space-x-3 px-4 py-2 rounded-xl transition-all text-sm ${
                        activeView === item.id
                          ? 'bg-gradient-to-r from-primary-500 to-primary-900 text-white shadow-lg dark:shadow-primary-500/30'
                          : 'text-slate-400 dark:text-gray-400 hover:bg-slate-700/30 dark:hover:bg-gray-800/30 hover:text-white'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {!isInvestor && filteredInvestorMenuItems.length > 0 && (
          <div>
            <button
              onClick={() => setInvestorMenuOpen(!investorMenuOpen)}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-xl transition-all ${
                filteredInvestorMenuItems.some(item => item.id === activeView)
                  ? 'bg-slate-700/50 dark:bg-gray-800/50 text-white'
                  : 'text-slate-300 dark:text-gray-300 hover:bg-slate-700/50 dark:hover:bg-gray-800/50 hover:text-white'
              }`}
            >
              <div className="flex items-center space-x-3">
                <TrendingUp className="w-5 h-5" />
                <span className="font-medium">Investor Management</span>
              </div>
              <ChevronDown className={`w-4 h-4 transition-transform ${investorMenuOpen ? 'rotate-180' : ''}`} />

            </button>

            {investorMenuOpen && (
              <div className="ml-4 mt-1 space-y-1">
                {filteredInvestorMenuItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      onClick={() => handleNavigate(item.id)}
                      className={`w-full flex items-center space-x-3 px-4 py-2 rounded-xl transition-all text-sm ${
                        activeView === item.id
                          ? 'bg-gradient-to-r from-primary-500 to-primary-900 text-white shadow-lg dark:shadow-primary-500/30'
                          : 'text-slate-400 dark:text-gray-400 hover:bg-slate-700/30 dark:hover:bg-gray-800/30 hover:text-white'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {!isInvestor && filteredFinancialMenuItems.length > 0 && (
          <div>
            <button
              onClick={() => setFinancialMenuOpen(!financialMenuOpen)}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-xl transition-all ${
                filteredFinancialMenuItems.some(item => item.id === activeView)
                  ? 'bg-slate-700/50 dark:bg-gray-800/50 text-white'
                  : 'text-slate-300 dark:text-gray-300 hover:bg-slate-700/50 dark:hover:bg-gray-800/50 hover:text-white'
              }`}
            >
              <div className="flex items-center space-x-3">
                <Wallet className="w-5 h-5" />
                <span className="font-medium">Financial Management</span>
              </div>
              <ChevronDown className={`w-4 h-4 transition-transform ${financialMenuOpen ? 'rotate-180' : ''}`} />

            </button>

            {financialMenuOpen && (
              <div className="ml-4 mt-1 space-y-1">
                {filteredFinancialMenuItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      onClick={() => handleNavigate(item.id)}
                      className={`w-full flex items-center space-x-3 px-4 py-2 rounded-xl transition-all text-sm ${
                        activeView === item.id
                          ? 'bg-gradient-to-r from-primary-500 to-primary-900 text-white shadow-lg dark:shadow-primary-500/30'
                          : 'text-slate-400 dark:text-gray-400 hover:bg-slate-700/30 dark:hover:bg-gray-800/30 hover:text-white'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </>
    );
  };

  return (
    <>
      <button
        onClick={() => setIsMobileOpen(!isMobileOpen)}
        className="lg:hidden fixed top-4 left-4 z-50 p-2 bg-gradient-to-br from-slate-800 to-slate-900 dark:from-gray-900 dark:to-gray-950 text-white rounded-xl shadow-lg hover:shadow-xl transition-all"
      >
        {isMobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
      </button>

      <div
        className={`fixed inset-0 bg-black bg-opacity-50 dark:bg-opacity-70 z-40 lg:hidden transition-opacity ${
          isMobileOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
        onClick={() => setIsMobileOpen(false)}
      />

      <aside
        className={`fixed inset-y-0 left-0 w-72 bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900 dark:from-gray-950 dark:via-gray-900 dark:to-gray-950 shadow-2xl z-40 transform transition-transform duration-300 ease-in-out ${
          isMobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="flex flex-col h-full">
          <div className="p-6 border-b border-slate-700/50">
            <div className="flex items-center justify-center">
              <img
                src="https://nektinno.indianmetaverse.in/layout/images/logo/white_no.png"
                alt="Logo"
                className="h-14 w-auto object-contain drop-shadow-lg"
              />
            </div>
          </div>

          <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
            <NavItems />
          </nav>

          <div className="p-4 border-t border-slate-700/50 dark:border-gray-800">
            <div className="text-xs text-slate-400 dark:text-gray-400 text-center font-medium">
              Version 1.0.0
            </div>
          </div>
        </div>
      </aside>
    </>
  );
};
