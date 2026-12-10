import { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, Shield, ChevronLeft, ChevronRight, Waves, Users, Briefcase, BarChart3, Bell, CheckSquare, User, Wallet, Activity, TrendingUp, IndianRupee } from 'lucide-react';
import { apiClient } from '../../lib/api-client';

interface Role {
  id: string;
  name: string;
  description: string;
  permissions: any;
  created_at: string;
}

interface MenuItem {
  id: string;
  label: string;
  icon: any;
  category: string;
}

const ALL_MENU_ITEMS: MenuItem[] = [
  { id: 'admin-dashboard', label: 'Admin Dashboard', icon: BarChart3, category: 'Admin' },
  { id: 'ponds', label: 'My Ponds', icon: Waves, category: 'Main' },
  { id: 'alerts', label: 'Alerts', icon: Bell, category: 'Main' },
  { id: 'tasks', label: 'Tasks', icon: CheckSquare, category: 'Main' },
  { id: 'reports', label: 'Reports', icon: BarChart3, category: 'Main' },
  { id: 'profile', label: 'Profile', icon: User, category: 'Main' },
  { id: 'roles', label: 'Role Management', icon: Shield, category: 'Administration' },
  { id: 'users', label: 'User Management', icon: Users, category: 'Administration' },
  { id: 'employees', label: 'Employee Management', icon: Briefcase, category: 'Administration' },
  { id: 'audit-log', label: 'Audit Log', icon: Activity, category: 'Administration' },
  { id: 'investors', label: 'Register Client', icon: Users, category: 'Investor Management' },
  { id: 'investments', label: 'Investment Tracking', icon: IndianRupee, category: 'Investor Management' },
  { id: 'investment-mapping', label: 'Pond Mapping', icon: Waves, category: 'Investor Management' },
  { id: 'financial-dashboard', label: 'Financial Dashboard', icon: BarChart3, category: 'Financial Management' },
  { id: 'income', label: 'Income', icon: TrendingUp, category: 'Financial Management' },
  { id: 'expenses', label: 'Expenses', icon: IndianRupee, category: 'Financial Management' },
  { id: 'investor-dashboard', label: 'Investor Dashboard', icon: BarChart3, category: 'Investor View' },
];

export const RoleManagement = () => {
  const [roles, setRoles] = useState<Role[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingRole, setEditingRole] = useState<Role | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
  });
  const [selectedMenuItems, setSelectedMenuItems] = useState<string[]>([]);

  useEffect(() => {
    loadRoles();
  }, []);

  const loadRoles = async () => {
    try {
      const data = await apiClient.roles.list();
      setRoles(data || []);
    } catch (error) {
      console.error('Error loading roles:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const permissions = {
        menu_items: selectedMenuItems,
      };

      const roleData = {
        name: formData.name,
        description: formData.description,
        permissions: permissions,
      };

      if (editingRole) {
        await apiClient.roles.update(editingRole.id, roleData);
      } else {
        await apiClient.roles.create(roleData);
      }

      setFormData({ name: '', description: '' });
      setSelectedMenuItems([]);
      setShowForm(false);
      setEditingRole(null);
      loadRoles();
    } catch (error: any) {
      console.error('Error saving role:', error);
      alert(error.message || 'Failed to save role');
    }
  };

  const handleEdit = (role: Role) => {
    setEditingRole(role);
    setFormData({
      name: role.name,
      description: role.description,
    });
    setSelectedMenuItems(role.permissions?.menu_items || []);
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this role? This may affect users assigned to this role.')) return;

    try {
      await apiClient.roles.delete(id);
      loadRoles();
    } catch (error: any) {
      console.error('Error deleting role:', error);
      alert(error.message || 'Failed to delete role');
    }
  };

  const handleCancel = () => {
    setShowForm(false);
    setEditingRole(null);
    setFormData({ name: '', description: '' });
    setSelectedMenuItems([]);
  };

  const handleMenuItemToggle = (menuId: string) => {
    setSelectedMenuItems(prev =>
      prev.includes(menuId)
        ? prev.filter(id => id !== menuId)
        : [...prev, menuId]
    );
  };

  const handleCategoryToggle = (category: string) => {
    const categoryItems = ALL_MENU_ITEMS.filter(item => item.category === category).map(item => item.id);
    const allSelected = categoryItems.every(id => selectedMenuItems.includes(id));

    if (allSelected) {
      setSelectedMenuItems(prev => prev.filter(id => !categoryItems.includes(id)));
    } else {
      setSelectedMenuItems(prev => [...new Set([...prev, ...categoryItems])]);
    }
  };

  const groupedMenuItems = ALL_MENU_ITEMS.reduce((acc, item) => {
    if (!acc[item.category]) {
      acc[item.category] = [];
    }
    acc[item.category].push(item);
    return acc;
  }, {} as Record<string, MenuItem[]>);

  const totalPages = Math.ceil(roles.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentRoles = roles.slice(startIndex, endIndex);

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  if (loading) {
    return <div className="text-center py-12">Loading roles...</div>;
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="text-2xl font-bold bg-gradient-to-r from-slate-800 to-slate-600 bg-clip-text text-transparent">Role Management</h2>
          <p className="text-slate-600 mt-1 font-medium">Define and manage system roles</p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center space-x-2 bg-gradient-to-r from-primary-500 to-primary-900 text-white px-4 py-2 rounded-xl hover:shadow-lg hover:shadow-primary-500/50 transition-all font-semibold"
        >
          <Plus className="w-5 h-5" />
          <span>Add Role</span>
        </button>
      </div>

      {showForm && (
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6 mb-6">
          <h3 className="text-lg font-semibold mb-4">
            {editingRole ? 'Edit Role' : 'Create New Role'}
          </h3>
          <form onSubmit={handleSubmit}>
            <div className="space-y-4 mb-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Role Name *
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  required
                  placeholder="e.g., Pond Supervisor"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Description
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  rows={3}
                  placeholder="Describe the responsibilities and scope of this role..."
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
                  Menu Permissions *
                </label>
                <div className="space-y-4 max-h-96 overflow-y-auto border border-gray-200 rounded-lg p-4">
                  {Object.entries(groupedMenuItems).map(([category, items]) => {
                    const categoryItems = items.map(item => item.id);
                    const allSelected = categoryItems.every(id => selectedMenuItems.includes(id));
                    const someSelected = categoryItems.some(id => selectedMenuItems.includes(id)) && !allSelected;

                    return (
                      <div key={category} className="space-y-2">
                        <div className="flex items-center space-x-2 pb-2 border-b border-gray-200">
                          <input
                            type="checkbox"
                            checked={allSelected}
                            ref={input => {
                              if (input) input.indeterminate = someSelected;
                            }}
                            onChange={() => handleCategoryToggle(category)}
                            className="w-4 h-4 text-primary-600 rounded focus:ring-2 focus:ring-primary-500"
                          />
                          <label className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                            {category}
                          </label>
                        </div>
                        <div className="ml-6 space-y-2">
                          {items.map((item) => {
                            const Icon = item.icon;
                            return (
                              <div key={item.id} className="flex items-center space-x-2">
                                <input
                                  type="checkbox"
                                  checked={selectedMenuItems.includes(item.id)}
                                  onChange={() => handleMenuItemToggle(item.id)}
                                  className="w-4 h-4 text-primary-600 rounded focus:ring-2 focus:ring-primary-500"
                                />
                                <Icon className="w-4 h-4 text-gray-500" />
                                <label className="text-sm text-gray-700 dark:text-gray-300">
                                  {item.label}
                                </label>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
                {selectedMenuItems.length === 0 && (
                  <p className="text-xs text-red-600 mt-1">Please select at least one menu item</p>
                )}
              </div>
            </div>
            <div className="flex space-x-3">
              <button
                type="button"
                onClick={handleCancel}
                className="px-4 py-2 border border-gray-300 text-slate-700 rounded-xl hover:bg-slate-50 transition-colors font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={selectedMenuItems.length === 0}
                className="px-4 py-2 bg-gradient-to-r from-primary-500 to-primary-900 text-white rounded-xl hover:shadow-lg hover:shadow-primary-500/50 transition-all font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {editingRole ? 'Update Role' : 'Create Role'}
              </button>
            </div>
          </form>
        </div>
      )}

      {roles.length === 0 && !showForm ? (
        <div className="text-center py-12 bg-gray-50 dark:bg-gray-700 rounded-xl">
          <Shield className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-600 dark:text-gray-300">No roles created yet</p>
        </div>
      ) : (
        <>
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-slate-50 border-b border-gray-200 dark:border-gray-700">
                  <tr>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-slate-700 uppercase tracking-wider">
                      Role Name
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-slate-700 uppercase tracking-wider">
                      Description
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-slate-700 uppercase tracking-wider">
                      Menu Permissions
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
                  {currentRoles.map((role) => (
                    <tr key={role.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-6 py-4">
                        <div className="flex items-center space-x-3">
                          <div className="bg-primary-100 p-2 rounded-lg">
                            <Shield className="w-4 h-4 text-primary-600" />
                          </div>
                          <span className="font-semibold text-gray-900 dark:text-white">{role.name}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600 dark:text-gray-300">
                        {role.description || 'No description provided'}
                      </td>
                      <td className="px-6 py-4 text-sm">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-primary-100 text-primary-800">
                          {role.permissions?.menu_items?.length || 0} menus
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600 dark:text-gray-300">
                        {new Date(role.created_at).toLocaleDateString('en-IN')}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex justify-end space-x-2">
                          <button
                            onClick={() => handleEdit(role)}
                            className="p-2 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 dark:bg-gray-700 rounded-lg transition-colors"
                            title="Edit"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(role.id)}
                            className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                            title="Delete"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-between mt-6">
              <div className="text-sm text-gray-600 dark:text-gray-300">
                Showing {startIndex + 1} to {Math.min(endIndex, roles.length)} of {roles.length} roles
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
      )}
    </div>
  );
};
