import { createContext, useContext, useState, useEffect } from 'react';
import { authService } from '../services';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('agridirect_token'));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const stored = localStorage.getItem('agridirect_user');
    if (stored && token) {
      setUser(JSON.parse(stored));
    }
    setLoading(false);
  }, [token]);

  const login = async (email, password) => {
    const res = await authService.login({ email, password });
    const { token: tkn, user: usr } = res.data;
    localStorage.setItem('agridirect_token', tkn);
    localStorage.setItem('agridirect_user', JSON.stringify(usr));
    setToken(tkn);
    setUser(usr);
    return usr;
  };

  const register = async (data) => {
    const res = await authService.register(data);
    const { token: tkn, user: usr } = res.data;
    localStorage.setItem('agridirect_token', tkn);
    localStorage.setItem('agridirect_user', JSON.stringify(usr));
    setToken(tkn);
    setUser(usr);
    return usr;
  };

  const logout = () => {
    localStorage.removeItem('agridirect_token');
    localStorage.removeItem('agridirect_user');
    setToken(null);
    setUser(null);
  };

  const updateUser = (updatedUser) => {
    setUser(updatedUser);
    localStorage.setItem('agridirect_user', JSON.stringify(updatedUser));
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, register, logout, updateUser, isAuthenticated: !!user }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
