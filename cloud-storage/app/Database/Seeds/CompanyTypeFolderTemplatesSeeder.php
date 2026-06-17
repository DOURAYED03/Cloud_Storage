<?php
namespace App\Database\Seeds;

use CodeIgniter\Database\Seeder;

class CompanyTypeFolderTemplatesSeeder extends Seeder
{
    public function run()
    {
        $templatesByType = [
            'Technology' => [
                'Company Administration' => ['Legal Documents', 'Vendor Contracts', 'HR Records'],
                'Product' => ['Roadmap', 'Specifications', 'Release Notes'],
                'Engineering' => ['Architecture', 'Source Deliverables', 'QA Reports'],
                'Security & Compliance' => ['Policies', 'Audits', 'Incident Reports'],
                'Customer Projects' => ['Statements of Work', 'Deliverables', 'Support Tickets'],
                'Finance' => ['Invoices', 'Purchase Orders', 'Tax Documents'],
            ],
            'Finance' => [
                'Client Files' => ['KYC Documents', 'Account Agreements', 'Risk Profiles'],
                'Compliance' => ['AML Reviews', 'Regulatory Filings', 'Audit Evidence'],
                'Operations' => ['Transactions', 'Reconciliations', 'Approvals'],
                'Reporting' => ['Monthly Reports', 'Quarterly Reports', 'Board Packs'],
                'Legal' => ['Contracts', 'Policies', 'Disputes'],
                'Archive' => ['Closed Accounts', 'Historical Statements'],
            ],
            'Healthcare' => [
                'Patient Administration' => ['Consent Forms', 'Insurance Documents', 'Referrals'],
                'Clinical Records' => ['Lab Results', 'Imaging', 'Treatment Plans'],
                'Compliance' => ['Privacy Policies', 'Accreditation', 'Incident Reports'],
                'Staff' => ['Licenses', 'Training Records', 'Schedules'],
                'Suppliers' => ['Medical Equipment', 'Pharmacy Orders', 'Service Contracts'],
                'Finance' => ['Billing', 'Claims', 'Receipts'],
            ],
            'Legal Services' => [
                'Client Matters' => ['Intake Forms', 'Engagement Letters', 'Correspondence'],
                'Case Documents' => ['Pleadings', 'Evidence', 'Court Filings'],
                'Contracts' => ['Drafts', 'Signed Agreements', 'Templates'],
                'Research' => ['Case Law', 'Legal Opinions', 'Notes'],
                'Billing' => ['Timesheets', 'Invoices', 'Retainers'],
                'Archive' => ['Closed Matters', 'Old Templates'],
            ],
            'Real Estate' => [
                'Properties' => ['Listings', 'Photos', 'Inspection Reports'],
                'Clients' => ['Buyer Files', 'Seller Files', 'Tenant Files'],
                'Transactions' => ['Offers', 'Contracts', 'Closing Documents'],
                'Property Management' => ['Leases', 'Maintenance Requests', 'Rent Records'],
                'Marketing' => ['Campaigns', 'Brochures', 'Market Analysis'],
                'Finance' => ['Commissions', 'Invoices', 'Tax Documents'],
            ],
            'Construction' => [
                'Projects' => ['Plans', 'Permits', 'Site Reports'],
                'Contracts' => ['Client Contracts', 'Subcontractors', 'Change Orders'],
                'Procurement' => ['Quotes', 'Purchase Orders', 'Supplier Invoices'],
                'Health & Safety' => ['Risk Assessments', 'Incident Reports', 'Training'],
                'Quality Control' => ['Inspections', 'Defect Lists', 'Handover Documents'],
                'Finance' => ['Budgets', 'Progress Billing', 'Receipts'],
            ],
            'Manufacturing' => [
                'Production' => ['Work Orders', 'Production Schedules', 'Batch Records'],
                'Quality Assurance' => ['Inspections', 'Non-Conformance Reports', 'Certifications'],
                'Supply Chain' => ['Suppliers', 'Purchase Orders', 'Shipping Documents'],
                'Maintenance' => ['Equipment Manuals', 'Service Logs', 'Spare Parts'],
                'Compliance' => ['Safety Policies', 'Environmental Reports', 'Audits'],
                'Finance' => ['Costing', 'Invoices', 'Inventory Reports'],
            ],
            'Retail' => [
                'Store Operations' => ['Procedures', 'Staff Schedules', 'Checklists'],
                'Inventory' => ['Stock Counts', 'Supplier Catalogs', 'Purchase Orders'],
                'Sales' => ['Daily Reports', 'Promotions', 'Returns'],
                'Customers' => ['Loyalty Program', 'Complaints', 'Feedback'],
                'Marketing' => ['Campaign Assets', 'Product Photos', 'Social Media'],
                'Finance' => ['POS Reports', 'Invoices', 'Tax Documents'],
            ],
            'Education' => [
                'Students' => ['Enrollment Forms', 'Transcripts', 'Progress Reports'],
                'Courses' => ['Syllabi', 'Lesson Plans', 'Assessments'],
                'Faculty' => ['Contracts', 'Certifications', 'Schedules'],
                'Administration' => ['Policies', 'Board Documents', 'Accreditation'],
                'Finance' => ['Tuition', 'Scholarships', 'Invoices'],
                'Events' => ['Calendars', 'Permissions', 'Photos'],
            ],
            'Hospitality' => [
                'Reservations' => ['Bookings', 'Guest Requests', 'Cancellations'],
                'Guests' => ['Profiles', 'Invoices', 'Feedback'],
                'Operations' => ['Housekeeping', 'Maintenance', 'Shift Reports'],
                'Food & Beverage' => ['Menus', 'Supplier Orders', 'Inventory'],
                'Events' => ['Contracts', 'Floor Plans', 'Vendor Details'],
                'Finance' => ['Daily Revenue', 'Purchases', 'Tax Documents'],
            ],
        ];

        $companyTypeIds = [];

        foreach (array_keys($templatesByType) as $typeName) {
            $companyType = $this->db->table('company_types')
                ->where('name', $typeName)
                ->where('created_by', null)
                ->get()
                ->getRowArray();

            if (! $companyType) {
                continue;
            }

            $companyTypeIds[$typeName] = (int) $companyType['id'];
        }

        if (empty($companyTypeIds)) {
            echo "No seeded company types found. Skipping folder template seeding.\n";
            return;
        }

        $this->db->table('company_type_folders')
            ->whereIn('company_type_id', array_values($companyTypeIds))
            ->where('created_by', null)
            ->delete();

        $now = date('Y-m-d H:i:s');

        foreach ($templatesByType as $typeName => $roots) {
            if (! isset($companyTypeIds[$typeName])) {
                continue;
            }

            $companyTypeId = $companyTypeIds[$typeName];

            foreach ($roots as $rootName => $children) {
                $this->db->table('company_type_folders')->insert([
                    'company_type_id' => $companyTypeId,
                    'name' => $rootName,
                    'parent_id' => null,
                    'created_by' => null,
                    'created_at' => $now,
                    'updated_at' => $now,
                ]);

                $parentId = (int) $this->db->insertID();

                foreach ($children as $childName) {
                    $this->db->table('company_type_folders')->insert([
                        'company_type_id' => $companyTypeId,
                        'name' => $childName,
                        'parent_id' => $parentId,
                        'created_by' => null,
                        'created_at' => $now,
                        'updated_at' => $now,
                    ]);
                }
            }
        }

        echo "Seeded realistic folder templates for " . count($companyTypeIds) . " company types.\n";
    }
}
?>
