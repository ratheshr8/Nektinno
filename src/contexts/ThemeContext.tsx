import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { useAuth } from './AuthContext';
import { apiClient } from '../lib/api-client';

type Theme = 'light' | 'dark';

interface ThemeContextType {
  theme: Theme;
  toggleTheme: () => Promise<void>;
  loading: boolean;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};

interface ThemeProviderProps {
  children: ReactNode;
}

export const ThemeProvider = ({ children }: ThemeProviderProps) => {
  const { user } = useAuth();
  const [theme, setTheme] = useState<Theme>('light');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadTheme();
  }, [user]);

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  const loadTheme = async () => {
    if (!user) {
      const savedTheme = localStorage.getItem('theme') as Theme | null;
      setTheme(savedTheme || 'light');
      setLoading(false);
      return;
    }

    try {
      const userData = await apiClient.users.get(user.id);
      const saved = (userData?.theme_preference || userData?.theme) as Theme | undefined;
      if (saved) {
        setTheme(saved);
        localStorage.setItem('theme', saved);
      } else {
        const savedTheme = localStorage.getItem('theme') as Theme | null;
        setTheme(savedTheme || 'light');
      }
    } catch (error) {
      console.error('Error loading theme:', error);
      const savedTheme = localStorage.getItem('theme') as Theme | null;
      setTheme(savedTheme || 'light');
    } finally {
      setLoading(false);
    }
  };

  const toggleTheme = async () => {
    const newTheme: Theme = theme === 'light' ? 'dark' : 'light';
    setTheme(newTheme);
    localStorage.setItem('theme', newTheme);

    if (user) {
      try {
        await apiClient.users.update(user.id, { theme_preference: newTheme });
      } catch (error) {
        console.error('Error saving theme:', error);
      }
    }
  };

  const value = {
    theme,
    toggleTheme,
    loading,
  };

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};
