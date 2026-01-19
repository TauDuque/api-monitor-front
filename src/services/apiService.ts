/* eslint-disable @typescript-eslint/no-explicit-any */
// src/services/apiService.ts
// Serviço centralizado para requisições da API

import type { MonitoredURL, URLCheck, Incident, AlertConfig } from "../types";

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";

// Callback para obter access token (será configurado pelo AuthContext)
let getAccessToken: (() => string | null) | null = null;
// Callback para refresh token (será configurado pelo AuthContext)
let refreshToken: (() => Promise<void>) | null = null;
// Callback para logout (será configurado pelo AuthContext)
let logout: (() => Promise<void>) | null = null;

/**
 * Configura callbacks para autenticação
 */
export function configureApiServiceAuth(config: {
  getAccessToken: () => string | null;
  refreshToken: () => Promise<void>;
  logout: () => Promise<void>;
}) {
  getAccessToken = config.getAccessToken;
  refreshToken = config.refreshToken;
  logout = config.logout;
}

class ApiService {
  private baseURL: string;

  constructor() {
    this.baseURL = API_BASE_URL;
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {},
    retryCount = 0
  ): Promise<T> {
    const url = `${this.baseURL}${endpoint}`;

    // Obter access token se disponível
    const token = getAccessToken?.() || null;
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      ...(options.headers as Record<string, string>),
    };

    // Adicionar Authorization header se token disponível
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }

    const defaultOptions: RequestInit = {
      headers,
    };

    const response = await fetch(url, { ...defaultOptions, ...options });

    // Se token expirado (401) e temos refresh token, tentar refresh e repetir requisição
    if (response.status === 401 && refreshToken && retryCount === 0) {
      try {
        await refreshToken();
        // Repetir requisição com novo token
        return this.request<T>(endpoint, options, retryCount + 1);
      } catch (error) {
        // Se refresh falhar, fazer logout
        if (logout) {
          await logout();
        }
        throw new Error("Sessão expirada. Por favor, faça login novamente.");
      }
    }

    if (!response.ok) {
      const errorText = await response.text();
      let errorMessage = `API Error: ${response.status} - ${errorText}`;

      try {
        const errorData = JSON.parse(errorText);
        errorMessage = errorData.error || errorData.message || errorMessage;
      } catch {
        // Se não for JSON, usar o texto original
      }

      console.error(`API Error: ${response.status} - ${errorText}`);
      throw new Error(errorMessage);
    }

    // Para respostas vazias (como 204 No Content em DELETE), retorna void
    const contentLength = response.headers.get("content-length");
    if (contentLength === "0" || response.status === 204) {
      return undefined as T;
    }

    return response.json();
  }

  // Monitored URLs
  async getMonitoredUrls(): Promise<MonitoredURL[]> {
    return this.request<MonitoredURL[]>("/api/monitored-urls");
  }

  async getMonitoredUrl(id: string): Promise<MonitoredURL> {
    return this.request<MonitoredURL>(`/api/monitored-urls/${id}`);
  }

  async createMonitoredUrl(data: any): Promise<MonitoredURL> {
    return this.request<MonitoredURL>("/api/monitored-urls", {
      method: "POST",
      body: JSON.stringify(data),
    });
  }

  async updateMonitoredUrl(id: string, data: any): Promise<MonitoredURL> {
    return this.request<MonitoredURL>(`/api/monitored-urls/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    });
  }

  async deleteMonitoredUrl(id: string): Promise<void> {
    return this.request<void>(`/api/monitored-urls/${id}`, {
      method: "DELETE",
    });
  }

  // URL Checks
  async getUrlHistory(id: string, params?: any): Promise<URLCheck[]> {
    const queryString = params
      ? "?" + new URLSearchParams(params).toString()
      : "";
    return this.request<URLCheck[]>(`/api/checks/${id}/history${queryString}`);
  }

  async getLatestChecks(): Promise<URLCheck[]> {
    return this.request<URLCheck[]>("/api/checks/latest");
  }

  async getUptimeMetrics(id: string, params: any): Promise<any> {
    const queryString = "?" + new URLSearchParams(params).toString();
    return this.request<any>(`/api/checks/${id}/uptime${queryString}`);
  }

  async getIncidents(id?: string): Promise<Incident[]> {
    const endpoint = id
      ? `/api/checks/${id}/incidents`
      : "/api/checks/incidents";
    return this.request<Incident[]>(endpoint);
  }

  // Alert Configurations
  async getAlertConfigs(): Promise<AlertConfig[]> {
    return this.request<AlertConfig[]>("/api/alert-configurations");
  }

  async getAlertConfigByUrl(urlId: string): Promise<AlertConfig | null> {
    return this.request<AlertConfig | null>(
      `/api/alert-configurations/url/${urlId}`
    );
  }

  async createAlertConfig(data: any): Promise<AlertConfig> {
    return this.request<AlertConfig>("/api/alert-configurations", {
      method: "POST",
      body: JSON.stringify(data),
    });
  }

  async updateAlertConfig(id: string, data: any): Promise<AlertConfig> {
    return this.request<AlertConfig>(`/api/alert-configurations/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    });
  }

  async deleteAlertConfig(id: string): Promise<void> {
    return this.request<void>(`/api/alert-configurations/${id}`, {
      method: "DELETE",
    });
  }
}

export const apiService = new ApiService();
export default apiService;
