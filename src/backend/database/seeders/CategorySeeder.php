<?php

namespace Database\Seeders;

use App\Models\Category;
use Illuminate\Database\Seeder;

class CategorySeeder extends Seeder
{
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