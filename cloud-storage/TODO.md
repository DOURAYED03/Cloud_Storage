# TODO — Company Type + Folder Templates + Client Provisioning

## Step 0 — Repo baseline
- [x] Identify tenant isolation patterns (`created_by`, `TenantModel`)
- [x] Identify folder hierarchy mechanism (`parent_folder_id` adjacency list)
- [x] Identify current provisioning/onboarding (currently only user creation + manual permissions)

## Step 1 — Migrations
- [ ] Add `company_type_id` to `clients` table
- [ ] Create `company_types` table
- [ ] Create `company_type_folders` table (nested via `parent_id`)

## Step 2 — Models
- [ ] `CompanyTypeModel`
- [ ] `CompanyTypeFolderTemplateModel`

## Step 3 — Service layer
- [ ] `ClientProvisioningService`
  - [ ] create client row
  - [ ] create client user (role=client)
  - [ ] clone folder templates into `folders`
  - [ ] create permissions rows for the new client user on cloned folders

## Step 4 — Admin endpoint
- [ ] Controller endpoint: `POST /admin/clients/create`
  - [ ] validate input (company_type_id, client name, user email/password)
  - [ ] call `ClientProvisioningService`

## Step 5 — Cloning + hierarchy algorithm explanation
- [ ] Produce explanation of template→folder cloning mapping

## Step 6 — Backward compatibility
- [ ] Do not change existing auth/admin/user/folder APIs.
- [ ] Existing user creation routes remain functional; new onboarding uses `/admin/clients/create`.

