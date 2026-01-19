// src/auth/AuthContext.tsx
// Context de autenticação para gerenciar estado do usuário
import React, { createContext, useState, useEffect, ReactNode } from "react";
import { configureApiServiceAuth } from "../services/apiService";

export interface User {
  id: string;
  email: string;
  name: string;
}

interface AuthContextType {
  user: User | null;
  accessToken: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, name: string) => Promise<void>;
  logout: () => Promise<void>;
  isAuthenticated: boolean;
  refreshToken: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  // Recuperar tokens do localStorage ao iniciar
  useEffect(() => {
    const storedToken = localStorage.getItem("accessToken");
    const storedUser = localStorage.getItem("user");
    const storedRefreshToken = localStorage.getItem("refreshToken");

    if (storedToken && storedUser && storedRefreshToken) {
      try {
        setAccessToken(storedToken);
        setUser(JSON.parse(storedUser));
      } catch (error) {
        console.error("Error parsing stored user data:", error);
        // Limpar dados inválidos
        localStorage.removeItem("accessToken");
        localStorage.removeItem("user");
        localStorage.removeItem("refreshToken");
      }
    }

    setLoading(false);
  }, []);

  const login = async (email: string, password: string) => {
    const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";
    const response = await fetch(`${API_BASE_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ error: "Login failed" }));
      throw new Error(errorData.error || "Failed to login");
    }

    const { user, accessToken, refreshToken } = await response.json();

    localStorage.setItem("accessToken", accessToken);
    localStorage.setItem("refreshToken", refreshToken);
    localStorage.setItem("user", JSON.stringify(user));

    setAccessToken(accessToken);
    setUser(user);
  };

  const register = async (email: string, password: string, name: string) => {
    const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";
    const response = await fetch(`${API_BASE_URL}/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password, name }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ error: "Registration failed" }));
      throw new Error(errorData.error || "Failed to register");
    }

    const { user, accessToken, refreshToken } = await response.json();

    localStorage.setItem("accessToken", accessToken);
    localStorage.setItem("refreshToken", refreshToken);
    localStorage.setItem("user", JSON.stringify(user));

    setAccessToken(accessToken);
    setUser(user);
  };

  const logout = async () => {
    const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";
    const refreshToken = localStorage.getItem("refreshToken");

    if (refreshToken) {
      try {
        await fetch(`${API_BASE_URL}/auth/logout`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ refreshToken }),
        });
      } catch (error) {
        console.error("Logout request failed:", error);
      }
    }

    localStorage.removeItem("accessToken");
    localStorage.removeItem("refreshToken");
    localStorage.removeItem("user");

    setAccessToken(null);
    setUser(null);
  };

  const refreshToken = async () => {
    const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";
    const storedRefreshToken = localStorage.getItem("refreshToken");

    if (!storedRefreshToken) {
      throw new Error("No refresh token available");
    }

    try {
      const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refreshToken: storedRefreshToken }),
      });

      if (!response.ok) {
        throw new Error("Failed to refresh token");
      }

      const { accessToken, refreshToken: newRefreshToken } = await response.json();

      localStorage.setItem("accessToken", accessToken);
      localStorage.setItem("refreshToken", newRefreshToken);

      setAccessToken(accessToken);
    } catch (error) {
      // Se refresh falhar, fazer logout
      await logout();
      throw error;
    }
  };

  // Configurar apiService para usar tokens automaticamente
  useEffect(() => {
    configureApiServiceAuth({
      getAccessToken: () => accessToken,
      refreshToken: refreshToken,
      logout: logout,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accessToken]);

  return (
    <AuthContext.Provider
      value={{
        user,
        accessToken,
        loading,
        login,
        register,
        logout,
        isAuthenticated: !!user && !!accessToken,
        refreshToken,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
