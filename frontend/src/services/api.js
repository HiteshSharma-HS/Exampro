import axios from 'axios';

export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const KEY = 'exampro_token';

export const getToken = () => localStorage.getItem(KEY) || sessionStorage.getItem(KEY);
export const clearToken = () => { localStorage.removeItem(KEY); sessionStorage.removeItem(KEY); };
export const setToken = (token, remember = true) => { clearToken(); (remember ? localStorage : sessionStorage).setItem(KEY, token); };

const api = axios.create({ baseURL: API_URL, timeout: 20000 });

api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (r) => r,
  (e) => {
    const isAuthCall = e.config?.url?.includes('/auth/login') || e.config?.url?.includes('/auth/register');
    if (e.response?.status === 401 && getToken() && !isAuthCall) {
      clearToken();
      window.dispatchEvent(new Event('auth:expired'));
    }
    return Promise.reject(e);
  }
);

export const errMsg = (e) =>
  e?.response?.data?.message || (e?.code === 'ERR_NETWORK' ? 'Cannot reach the server. Check your connection and try again.' : e?.message) || 'Something went wrong';

export const get = (url, params) => api.get(url, { params }).then((r) => r.data);
export const post = (url, body) => api.post(url, body).then((r) => r.data);
export const put = (url, body) => api.put(url, body).then((r) => r.data);
export const del = (url) => api.delete(url).then((r) => r.data);

export async function downloadFile(url, fallbackName) {
  const res = await api.get(url, { responseType: 'blob' });
  const href = URL.createObjectURL(res.data);
  const a = document.createElement('a');
  a.href = href;
  a.download = fallbackName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(href);
}

export default api;
