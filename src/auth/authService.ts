// src/auth/authService.ts
// Serviço de autenticação para chamadas API
import { User } from "./AuthContext";

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";

export interface AuthResponse {
  user: User;
  accessToken: string;
  refreshToken: string;
}

export interface TokenResponse {
  accessToken: string;
  refreshToken: string;
}

export const authService = {
  /**
   * Faz login de um usuário
   */
  async login(email: string, password: string): Promise<AuthResponse> {
    const response = await fetch(`${API_BASE_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ error: "Login failed" }));
      throw new Error(errorData.error || "Failed to login");
    }

    return response.json();
  },

  /**
   * Registra um novo usuário
   */
  async register(email: string, password: string, name: string): Promise<AuthResponse> {
    const response = await fetch(`${API_BASE_URL}/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password, name }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ error: "Registration failed" }));
      throw new Error(errorData.error || "Failed to register");
    }

    return response.json();
  },

  /**
   * Renova tokens usando refresh token
   */
  async refresh(refreshToken: string): Promise<TokenResponse> {
    const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ error: "Refresh failed" }));
      throw new Error(errorData.error || "Failed to refresh token");
    }

    return response.json();
  },

  /**
   * Faz logout revogando refresh token
   */
  async logout(refreshToken: string): Promise<void> {
    try {
      await fetch(`${API_BASE_URL}/auth/logout`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refreshToken }),
      });
    } catch (error) {
      console.error("Logout request failed:", error);
      // Não lançar erro, logout local mesmo se request falhar
    }
  },
};
