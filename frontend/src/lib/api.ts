import axios from 'axios';

const API_URL = 'http://localhost:8001/api';

export const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const uploadInvoice = async (file: File) => {
  const formData = new FormData();
  formData.append('file', file);

  const response = await api.post('/upload', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });

  return response.data;
};

export const fetchInvoices = async () => {
  const response = await api.get('/invoices');
  return response.data;
};

export const getInvoice = async (id: string) => {
  const response = await api.get(`/invoices/${id}`);
  return response.data;
};

export const updateInvoiceData = async (id: string, data: any) => {
  const response = await api.put(`/invoices/${id}/correct`, data);
  return response.data;
};
