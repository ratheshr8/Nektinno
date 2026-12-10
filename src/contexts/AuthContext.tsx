import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { apiClient } from '../lib/api-client';
import { saveSession, getSession, clearSession } from '../lib/auth-helpers';

interface User {
  id: string;
  email: string | null;
  phone_number: string | null;
  full_name: string;
  role_id: number;
  is_admin: boolean;
}

interface Session {
  userId: string;
  token: string;
  email: string;
  fullName: string;
  expiresAt: number;
}

interface AuthError {
  message: string;
}

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  signUp: (emailOrPhone: string, password: string, fullName: string) => Promise<{ error: AuthError | null }>;
  signIn: (emailOrPhone: string, password: string) => Promise<{ error: AuthError | null }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider = ({ children }: AuthProviderProps) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadSession = async () => {
      const savedSession = getSession();
      if (savedSession) {
        try {
          apiClient.setToken(savedSession.token);
          const user = await apiClient.auth.getUser();
          setUser(user);
          setSession(savedSession);
        } catch (error) {
          clearSession();
          apiClient.setToken(null);
        }
      }
      setLoading(false);
    };

    loadSession();
  }, []);

  const signUp = async (emailOrPhone: string, password: string, fullName: string) => {
    try {
      const isEmail = emailOrPhone.includes('@');
      const isPhone = /^\+?[\d\s\-()]+$/.test(emailOrPhone);

      if (!isEmail && !isPhone) {
        return { error: { message: 'Please provide a valid email or phone number' } };
      }

      const signupData: any = {
        password,
        full_name: fullName,
      };

      if (isEmail) {
        signupData.email = emailOrPhone;
      } else {
        signupData.phone_number = emailOrPhone;
      }

      const { user: newUser, token } = await apiClient.auth.signUp(signupData);
      const identifier = newUser.email || newUser.phone_number || '';
      saveSession(newUser.id, token, identifier, newUser.full_name);
      setUser(newUser);
      setSession({ userId: newUser.id, token, email: identifier, fullName: newUser.full_name, expiresAt: Date.now() + 7 * 24 * 60 * 60 * 1000 });

      return { error: null };
    } catch (err: any) {
      return { error: { message: err.message || 'Sign up failed' } };
    }
  };

  const signIn = async (emailOrPhone: string, password: string) => {
    try {
      const isEmail = emailOrPhone.includes('@');

      const signinData: any = {
        password,
      };

      if (isEmail) {
        signinData.email = emailOrPhone;
      } else {
        signinData.phone_number = emailOrPhone;
      }

      const { user: userData, token } = await apiClient.auth.signIn(signinData);
      const identifier = userData.email || userData.phone_number || '';
      saveSession(userData.id, token, identifier, userData.full_name);
      setUser(userData);
      setSession({ userId: userData.id, token, email: identifier, fullName: userData.full_name, expiresAt: Date.now() + 7 * 24 * 60 * 60 * 1000 });

      return { error: null };
    } catch (err: any) {
      return { error: { message: err.message || 'Sign in failed' } };
    }
  };

  const signOut = async () => {
    try {
      await apiClient.auth.signOut();
    } catch (error) {
      console.error('Sign out error:', error);
    }
    clearSession();
    setUser(null);
    setSession(null);
  };

  const value = {
    user,
    session,
    loading,
    signUp,
    signIn,
    signOut,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
