<?php

namespace Database\Seeders;

use App\Models\Campaign;
use App\Models\Category;
use App\Models\User;
use Illuminate\Database\Seeder;

class CampaignSeeder extends Seeder
{
    public function run(): void
    {
        $manager = User::where('email', 'pengelola@berbagikita.test')->firstOrFail();
        $categories = Category::pluck('id', 'name');

        $campaigns = [
            [
                'slug' => 'bantu-biaya-sekolah-anak-desa',
                'title' => 'Bantu Biaya Sekolah Anak Desa',
                'category' => 'Pendidikan',
                'description' => 'Penggalangan dana untuk seragam, buku, dan perlengkapan sekolah anak-anak di desa binaan. (Data contoh)',
                'target_amount' => 25000000,
            ],
            [
                'slug' => 'bantuan-pengobatan-warga-kurang-mampu',
                'title' => 'Bantuan Pengobatan Warga Kurang Mampu',
                'category' => 'Kesehatan',
                'description' => 'Dana untuk membantu biaya pengobatan dan pemeriksaan kesehatan warga kurang mampu. (Data contoh)',
                'target_amount' => 40000000,
            ],
            [
                'slug' => 'peduli-korban-banjir',
                'title' => 'Peduli Korban Banjir',
                'category' => 'Bencana Alam',
                'description' => 'Bantuan makanan, selimut, dan kebutuhan dasar bagi korban banjir. (Data contoh)',
                'target_amount' => 15000000,
            ],
        ];

        foreach ($campaigns as $item) {
            $campaign = Campaign::firstOrNew(['slug' => $item['slug']]);
            $campaign->forceFill([
                'manager_id' => $manager->id,
                'category_id' => $categories[$item['category']],
                'title' => $item['title'],
                'description' => $item['description'],
                'target_amount' => $item['target_amount'],
                'deadline' => now()->addDays(30)->toDateString(),
                'status' => Campaign::STATUS_AKTIF,
            ])->save();
        }
    }
}