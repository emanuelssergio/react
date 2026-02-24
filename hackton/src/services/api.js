import axios from 'axios';

const BACKEND_URL = "http://localhost:3000"; 

const api = axios.create({
  baseURL: BACKEND_URL,
  timeout: 15000,
});

export const safeRequest = async (method, endpoint, data = null, params = null) => {
  try {
    const response = await api({
      method,
      url: endpoint,
      data,
      params,
    });
    return { data: response.data, error: null };
  } catch (err) {
    const msg = err.response?.data?.error || err.response?.data || err.message;
    return { data: null, error: typeof msg === 'object' ? JSON.stringify(msg) : msg };
  }
};