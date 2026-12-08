# syntax=docker/dockerfile:1
# Image BACKEND (Laravel API). Image web/frontend ada di docker/web/web.Dockerfile.

# ===== Tahap 1: dependensi PHP (Composer) =====
FROM composer:2 AS vendor
WORKDIR /app
COPY src/backend/composer.json src/backend/composer.lock ./
RUN composer install --no-dev --no-scripts --no-autoloader --prefer-dist \
    --no-interaction --ignore-platform-reqs
COPY src/backend/ ./
RUN composer dump-autoload --no-dev --optimize --no-scripts

# ===== Tahap 2: image akhir (PHP + Apache) =====
FROM php:8.4-apache AS app

RUN apt-get update && apt-get install -y --no-install-recommends \
        libzip-dev libpng-dev libjpeg-dev libfreetype6-dev libonig-dev unzip \
    && docker-php-ext-configure gd --with-freetype --with-jpeg \
    && docker-php-ext-install pdo_mysql mbstring bcmath zip gd opcache \
    && a2enmod rewrite headers \
    && rm -rf /var/lib/apt/lists/*

# Composer tersedia di container (memudahkan `php artisan install:api`, `composer require`, dll.)
COPY --from=composer:2 /usr/bin/composer /usr/bin/composer

# Konfigurasi PHP untuk produksi + batas unggahan gambar kampanye
RUN mv "$PHP_INI_DIR/php.ini-production" "$PHP_INI_DIR/php.ini" \
    && printf "upload_max_filesize=5M\npost_max_size=8M\n" > "$PHP_INI_DIR/conf.d/uploads.ini"

# Document root Apache mengarah ke folder public Laravel
ENV APACHE_DOCUMENT_ROOT=/var/www/html/public
RUN sed -ri -e 's!/var/www/html!${APACHE_DOCUMENT_ROOT}!g' /etc/apache2/sites-available/*.conf \
    && sed -ri -e 's!/var/www/!${APACHE_DOCUMENT_ROOT}!g' /etc/apache2/apache2.conf /etc/apache2/conf-available/*.conf

WORKDIR /var/www/html
COPY --from=vendor /app/ /var/www/html/

COPY docker/backend/entrypoint.sh /usr/local/bin/entrypoint.sh
RUN sed -i 's/\r$//' /usr/local/bin/entrypoint.sh \
    && chmod +x /usr/local/bin/entrypoint.sh \
    && chown -R www-data:www-data /var/www/html/storage /var/www/html/bootstrap/cache

EXPOSE 80
ENTRYPOINT ["entrypoint.sh"]
CMD ["apache2-foreground"]