import { api, unwrapApiResponse } from './api';
import type { AxiosResponse } from 'axios';

/**
 * Create a new company type.
 * Route: POST /api/admin/company-types
 * Returns { id, name } — id may be integer from backend, coerced to string here.
 */
export const createCompanyType = async (
  name: string,
): Promise<{ id: string; name: string }> => {
  const response = await api.post('/admin/company-types', { name });
  const data = unwrapApiResponse<{ id: number | string; name: string }>(
    response as AxiosResponse<any>,
  );
  return { id: String(data.id), name: data.name };
};

/**
 * Create a folder template under a given company type.
 * Route: POST /api/admin/company-types/{companyTypeId}/folder-templates
 * parentId is the real API id (string, coerced from backend int) or null.
 */
export const createFolderTemplate = async (payload: {
  name: string;
  companyTypeId: string;
  parentId: string | null;
}): Promise<{ id: string }> => {
  const { name, companyTypeId, parentId } = payload;
  const response = await api.post(
    `/admin/company-types/${companyTypeId}/folder-templates`,
    {
      name,
      parent_id: parentId !== null ? Number(parentId) : null,
    },
  );
  const data = unwrapApiResponse<{ id: number | string }>(
    response as AxiosResponse<any>,
  );
  return { id: String(data.id) };
};
