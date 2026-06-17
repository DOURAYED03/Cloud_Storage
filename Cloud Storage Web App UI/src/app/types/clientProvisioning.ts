export type CompanyType = { id: number; name: string };

export type FolderTreeNode = {
  id: number;
  name: string;
  children?: FolderTreeNode[];
};

export type ClientProvisionResponse = {
  client?: any;
  user?: any;
  company_type?: CompanyType;
  folders?: FolderTreeNode[];
};

