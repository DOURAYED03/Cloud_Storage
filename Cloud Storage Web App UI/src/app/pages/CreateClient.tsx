import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { Plus } from 'lucide-react';
import { AppLayout } from '../components/layout/AppLayout';
import { useLanguage } from '../context/LanguageContext';
import { useApp } from '../context/AppContext';
import { getCompanyTypes, provisionClient } from '../services/clientProvisioningApi';
import CreateCompanyTypeModal from '../components/CreateCompanyTypeModal';

export type CompanyType = { id: number; name: string };
export type FolderTreeNode = { id: number; name: string; children?: FolderTreeNode[] };
export type ClientProvisionResponse = {
  client?: any;
  user?: any;
  company_type?: CompanyType;
  folders?: FolderTreeNode[];
};

function FolderTree({ nodes, level = 0 }: { nodes: FolderTreeNode[]; level?: number }) {
  const [openMap, setOpenMap] = useState<Record<number, boolean>>({});

  const toggle = (id: number) => {
    setOpenMap((prev) => ({ ...prev, [id]: !(prev[id] ?? true) }));
  };

  return (
    <div className={level === 0 ? '' : 'mt-2'}>
      {nodes.map((n) => {
        const children = n.children ?? [];
        const hasChildren = children.length > 0;
        const open = openMap[n.id] ?? (level < 1);

        return (
          <div key={n.id} className="pl-2">
            <div className="flex items-center gap-2">
              {hasChildren ? (
                <button
                  type="button"
                  onClick={() => toggle(n.id)}
                  className="w-6 h-6 rounded hover:bg-accent flex items-center justify-center"
                  style={{ fontSize: 12 }}
                >
                  {open ? '−' : '+'}
                </button>
              ) : (
                <span className="w-6 h-6" />
              )}
              <span style={{ fontSize: 13, fontWeight: 600 }}>{n.name}</span>
            </div>
            {hasChildren && open && <FolderTree nodes={children} level={level + 1} />}
          </div>
        );
      })}
    </div>
  );
}


type FlowState = 'idle' | 'loading' | 'success' | 'error';

// Dummy no-ops for modal props we don't need in this context
const noop = async () => {};
const noopDispatch = () => {};

export function CreateClient() {
  const { currentUser } = useApp();
  const { t } = useLanguage();

  const [state, setState] = useState<FlowState>('idle');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [companyTypeId, setCompanyTypeId] = useState<number | ''>('');

  const [companyTypes, setCompanyTypes] = useState<CompanyType[]>([]);
  const [showCreateTemplateModal, setShowCreateTemplateModal] = useState(false);

  const [created, setCreated] = useState<ClientProvisionResponse | null>(null);

  const loadCompanyTypes = () => {
    getCompanyTypes()
      .then((types) => setCompanyTypes(types))
      .catch(() => setCompanyTypes([]));
  };

  useEffect(() => {
    loadCompanyTypes();
  }, []);

  const canSubmit = useMemo(() => {
    return (
      state !== 'loading' &&
      !!name.trim() &&
      !!email.trim() &&
      !!password &&
      typeof companyTypeId === 'number' &&
      companyTypeId > 0
    );
  }, [state, name, email, password, companyTypeId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!currentUser) {
      toast.error('Not authenticated');
      return;
    }

    if (!name.trim()) {
      toast.error(t('toast_fill_all') || 'Name is required');
      return;
    }
    if (!email.trim()) {
      toast.error(t('toast_fill_all') || 'Email is required');
      return;
    }
    if (!password || password.length < 8) {
      toast.error(t('toast_pw_length') || 'Password must be at least 8 characters');
      return;
    }
    if (typeof companyTypeId !== 'number' || companyTypeId <= 0) {
      toast.error('Company type is required');
      return;
    }

    setState('loading');
    setErrorMsg(null);
    setCreated(null);

  try {
      const res = await provisionClient({
        name: name.trim(),
        email: email.trim(),
        password,
        company_type_id: companyTypeId as number,
      });


      setCreated(res);
      setState('success');
      toast.success('✔ Client created successfully');
    } catch (err: any) {
      const msg = err?.message || 'Client provisioning failed';
      setErrorMsg(msg);
      setState('error');
      toast.error(msg);
    }
  };

  const reset = () => {
    setState('idle');
    setErrorMsg(null);
    setCreated(null);
    setName('');
    setEmail('');
    setPassword('');
    setCompanyTypeId('');
  };

  const folderTree: FolderTreeNode[] = useMemo(() => {
    if (!created?.folders) return [];
    return created.folders as any;
  }, [created]);

  // Called by CreateCompanyTypeModal after a new template is saved
  const handleTemplateCreated = async () => {
    loadCompanyTypes();
  };

  const handleSelectChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value;
    if (val === '__create_new__') {
      setShowCreateTemplateModal(true);
      return;
    }
    setCompanyTypeId(val ? Number(val) : '');
  };

  return (
    <AppLayout>
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="mb-2">
          <h1 className="text-2xl font-bold">Create Client</h1>
          <p className="text-sm text-muted-foreground mt-1">
            {t('client_provision_desc') || 'Select a company type. We will auto-generate the default folder structure.'}
          </p>
        </div>

        {state !== 'success' && (
          <form onSubmit={handleSubmit} className="bg-card border border-border rounded-2xl p-6 space-y-4">
            <div>
              <label className="block text-xs text-muted-foreground mb-1">Name</label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Acme Inc."
                className="w-full px-3 py-2 rounded-xl border border-border bg-background text-foreground outline-none focus:border-primary"
              />
            </div>

            <div>
              <label className="block text-xs text-muted-foreground mb-1">Email</label>
              <input
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="client@company.com"
                type="email"
                className="w-full px-3 py-2 rounded-xl border border-border bg-background text-foreground outline-none focus:border-primary"
              />
            </div>

            <div>
              <label className="block text-xs text-muted-foreground mb-1">Password</label>
              <input
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                type="password"
                className="w-full px-3 py-2 rounded-xl border border-border bg-background text-foreground outline-none focus:border-primary"
              />
              <p className="text-xs text-muted-foreground mt-1">Min length: 8</p>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs text-muted-foreground">Company Type</label>
              
              </div>

              <select
                value={companyTypeId}
                onChange={handleSelectChange}
                className="w-full px-3 py-2 rounded-xl border border-border bg-background text-foreground outline-none focus:border-primary"
              >
                <option value="">Select company type</option>
                {companyTypes.map((ct) => (
                  <option key={ct.id} value={ct.id}>
                    {ct.name}
                  </option>
                ))}
                <option value="__create_new__" style={{ color: 'var(--cs-blue)', fontWeight: 600 }}>
                  ＋ Create new template…
                </option>
              </select>
              <p className="text-xs text-muted-foreground mt-1">
                {t('company_type_required') || 'Required'}.
              </p>
            </div>

            {errorMsg && (
              <div className="text-sm text-red-500">{errorMsg}</div>
            )}

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={reset}
                disabled={state === 'loading'}
                className="flex-1 py-2.5 rounded-xl border border-border hover:bg-accent transition-colors disabled:opacity-50"
              >
                Reset
              </button>
              <button
                type="submit"
                disabled={!canSubmit}
                className="flex-1 py-2.5 rounded-xl text-white transition-opacity disabled:opacity-50 flex items-center justify-center gap-2"
                style={{ background: 'var(--cs-blue)' }}
              >
                {state === 'loading' ? 'Provisioning…' : 'Create'}
              </button>
            </div>
          </form>
        )}

        {state === 'success' && created && (
          <div className="bg-card border border-border rounded-2xl p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-green-600 font-semibold">✔ Client created successfully</p>
                <p className="text-sm text-muted-foreground mt-1">
                  Company Type ID: <span className="font-medium">{created.company_type?.id ?? '—'}</span>
                  {created.company_type?.name ? (
                    <>
                      {' '}· <span className="font-medium">{created.company_type.name}</span>
                    </>
                  ) : null}
                </p>
                <p className="text-sm text-muted-foreground mt-1">Provisioning completed. Default folders are ready.</p>
              </div>
              <button
                onClick={reset}
                className="px-4 py-2 rounded-xl border border-border hover:bg-accent transition-colors text-sm"
              >
                Create another
              </button>
            </div>

            <div className="pt-2">
              <h2 className="text-lg font-semibold mb-3">Folder preview</h2>
              {folderTree.length > 0 ? (
                <div className="border border-border rounded-xl p-4">
                  <FolderTree nodes={folderTree} />
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">No folders generated.</p>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Create Company Type Modal — opened from either the button or the select option */}
      <CreateCompanyTypeModal
        open={showCreateTemplateModal}
        onClose={() => setShowCreateTemplateModal(false)}
        companyTypes={companyTypes}
        selectedCompanyTypeId={typeof companyTypeId === 'number' ? companyTypeId : null}
        templates={[]}
        setTemplates={noopDispatch as any}
        loadTemplates={noop as any}
        reloadCompanyTypes={handleTemplateCreated}
        setSelectedCompanyTypeId={(id) => {
          if (typeof id === 'function') {
            // functional update — resolve it against current value then set
            const resolved = (id as (prev: number | null) => number | null)(
              typeof companyTypeId === 'number' ? companyTypeId : null,
            );
            if (resolved !== null) setCompanyTypeId(resolved);
          } else if (id !== null) {
            setCompanyTypeId(id);
          }
        }}
        setSaving={noopDispatch as any}
        setLoadingTemplates={noopDispatch as any}
      />
    </AppLayout>
  );
}
