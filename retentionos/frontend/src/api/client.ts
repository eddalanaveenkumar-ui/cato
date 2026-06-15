import axios from 'axios';

// The Vite configuration maps /api to http://localhost:8000
export const api = axios.create({
  baseURL: '',
  headers: {
    'Content-Type': 'application/json',
  },
});
