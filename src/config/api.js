const configuredBaseUrl = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');
const useSameOrigin = import.meta.env.DEV && !configuredBaseUrl;

export const API_ORIGIN = useSameOrigin ? '' : configuredBaseUrl;
export const API_V1_BASE_URL = `${API_ORIGIN}/api/v1`;
