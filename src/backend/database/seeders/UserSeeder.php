<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class UserSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $accounts = [
            ['name' => 'Pengelola Demo', 'email' => 'pengelola@berbagikita.test', 'role' => User::ROLE_PENGELOLA],
            ['name' => 'Donatur Demo', 'email' => 'donatur@berbagikita.test', 'role' => User::ROLE_DONATUR],
        ];
 
        foreach ($accounts as $account) {
            $user = User::firstOrNew(['email' => $account['email']]);
            $user->name = $account['name'];
            $user->password = 'Password123';
            $user->role = $account['role'];
            $user->save();
        }
    }
}
