export interface ApiHealthResponse {
  status: string;
}

export interface ApiStatusResponse {
  service: string;
  version: string;
  environment: string;
  status: string;
  timestamp: string;
  phase: string;
  capabilities: Record<string, boolean>;
}
