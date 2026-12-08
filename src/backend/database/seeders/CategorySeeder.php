<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class CategorySeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $categories = [
            ['name' => 'Pendidikan', 'description' => 'Bantuan biaya pendidikan dan perlengkapan belajar.'],
            ['name' => 'Kesehatan', 'description' => 'Bantuan biaya pengobatan dan layanan kesehatan.'],
            ['name' => 'Bencana Alam', 'description' => 'Bantuan untuk korban bencana alam.'],
            ['name' => 'Sosial dan Kemanusiaan', 'description' => 'Bantuan untuk kegiatan sosial dan kemanusiaan.'],
            ['name' => 'Lingkungan', 'description' => 'Kegiatan pelestarian dan perbaikan lingkungan.'],
        ];
 
        foreach ($categories as $category) {
            Category::updateOrCreate(['name' => $category['name']], $category);
        }
    }
}
