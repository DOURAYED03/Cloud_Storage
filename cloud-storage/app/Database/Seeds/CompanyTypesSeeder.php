<?php
namespace App\Database\Seeds;

use CodeIgniter\Database\Seeder;

class CompanyTypesSeeder extends Seeder
{
    public function run()
    {
        $now = date('Y-m-d H:i:s');

        $companyTypes = [
            'Technology',
            'Finance',
            'Healthcare',
            'Legal Services',
            'Real Estate',
            'Construction',
            'Manufacturing',
            'Retail',
            'Education',
            'Hospitality',
        ];

        foreach ($companyTypes as $name) {
            $existing = $this->db->table('company_types')
                ->where('name', $name)
                ->where('created_by', null)
                ->get()
                ->getRowArray();

            if ($existing) {
                continue;
            }

            $this->db->table('company_types')->insert([
                'name' => $name,
                'created_by' => null,
                'created_at' => $now,
                'updated_at' => $now,
            ]);
        }
    }
}
?>
