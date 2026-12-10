<?php

namespace App\Console\Commands;

use App\Support\StatusRefresher;
use Illuminate\Console\Command;

class RefreshStatuses extends Command
{
    protected $signature = 'app:refresh-statuses';

    protected $description = 'Ubah donasi pending yang kedaluwarsa menjadi expired dan kampanye yang lewat batas waktu menjadi selesai';

    public function handle(): int
    {
        $result = StatusRefresher::run();

        $this->info('Donasi expired: '.$result['expired_donations']);
        $this->info('Kampanye selesai: '.$result['finished_campaigns']);

        return self::SUCCESS;
    }
}