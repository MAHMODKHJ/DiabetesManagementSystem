import axios from 'axios';
import * as SecureStore from 'expo-secure-store';
import Constants from 'expo-constants';

// Expo Go: reuse the dev machine's LAN IP that Metro is served from (e.g. "192.168.1.5:8081"),
// so a physical phone on the same Wi-Fi reaches the backend without hardcoding an IP.
const devHost = Constants.expoConfig?.hostUri?.split(':')[0];
const BASE_URL = devHost ? `http://${devHost}:5000/api` : 'http://10.0.2.2:5000/api';

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 10000,
  headers: { 'Content-Type': 'application/json' },
});

// Attach JWT token to every request
api.interceptors.request.use(async (config) => {
  const token = await SecureStore.getItemAsync('authToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default api;
