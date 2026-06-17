import { api } from './apiCore';
import type { ClientProvisionResponse, CompanyType } from '../types/clientProvisioning';

export const getCompanyTypes = async (): Promise<CompanyType[]> => {
  const res = await api.get('/admin/company-types');
  const body = res.data;

  if (body?.status === 'error') {
    throw new Error(body?.message || 'Failed to load company types');
  }

  const data = body?.data ?? body;
  return Array.isArray(data) ? data : [];
};

export const provisionClient = async (payload: {
  name: string;
  email: string;
  password: string;
  company_type_id: number;
}): Promise<ClientProvisionResponse> => {
  const res = await api.post<ClientProvisionResponse | any>('/admin/clients/provision', payload, {
    headers: { 'Content-Type': 'application/json' },
  });

  // Backend uses respondSuccess => { status: 'success', data: ... }
  const body = res.data;
  if (body?.status === 'error') {
    throw new Error(body?.message || 'Client provisioning failed');
  }

  return body?.data ?? body;
};

