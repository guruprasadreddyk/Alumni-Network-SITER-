import axios from 'axios';

// Configure axios defaults
axios.defaults.withCredentials = true;
// Use proxy in development, or environment variable in production
axios.defaults.baseURL = process.env.NODE_ENV === 'production' 
  ? (process.env.REACT_APP_API_URL || '') 
  : '';

// Add request interceptor for logging
axios.interceptors.request.use(
  (config) => {
    console.log('Making request to:', config.url);
    return config;
  },
  (error) => {
    console.error('Request error:', error);
    return Promise.reject(error);
  }
);

// Add response interceptor for error handling
axios.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    console.error('Response error:', error);
    if (error.response?.status === 401) {
      // Handle unauthorized access
      console.log('Unauthorized access detected');
    }
    return Promise.reject(error);
  }
);

export default axios;
