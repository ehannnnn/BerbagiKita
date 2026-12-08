#!/bin/sh
set -e
cd /var/www/html

# Pastikan folder storage tersedia (volume baru bisa saja kosong)
mkdir -p storage/framework/cache storage/framework/sessions storage/framework/views \
         storage/logs storage/app/public bootstrap/cache
chown -R www-data:www-data storage bootstrap/cache 2>/dev/null || true

# Tautan storage agar gambar unggahan bisa diakses lewat /storage
php artisan storage:link --force > /dev/null 2>&1 || true

# Migrasi database otomatis (aktifkan lewat RUN_MIGRATIONS=true di .env)
if [ "${RUN_MIGRATIONS:-false}" = "true" ]; then
    php artisan migrate --force
fi

# Cache konfigurasi hanya untuk produksi
if [ "${APP_ENV:-production}" = "production" ]; then
    php artisan config:cache
    php artisan route:cache
fi

exec "$@"