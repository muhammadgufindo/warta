# syntax=docker/dockerfile:1.7

FROM composer:2.8 AS vendor
WORKDIR /app
COPY composer.json composer.lock ./
RUN composer install --no-dev --no-scripts --no-autoloader --no-interaction --no-progress --ignore-platform-reqs
COPY . .
RUN composer dump-autoload --no-dev --classmap-authoritative --no-scripts

FROM php:8.4-fpm-alpine AS runtime
RUN apk add --no-cache libwebp libjpeg-turbo libpng libpq \
    && apk add --no-cache --virtual .build-deps $PHPIZE_DEPS libwebp-dev libjpeg-turbo-dev libpng-dev zlib-dev postgresql-dev \
    && docker-php-ext-configure gd --with-webp --with-jpeg \
    && docker-php-ext-install -j"$(nproc)" pdo_pgsql opcache gd \
    && pecl install redis \
    && docker-php-ext-enable redis \
    && apk del .build-deps \
    && rm -rf /tmp/pear
COPY docker/php.ini /usr/local/etc/php/conf.d/zz-warta.ini
COPY docker/fpm.conf /usr/local/etc/php-fpm.d/zz-warta.conf
WORKDIR /var/www/html
COPY --from=vendor --chown=www-data:www-data /app /var/www/html
RUN mkdir -p storage/framework/cache storage/framework/views storage/logs storage/app/public/posts bootstrap/cache \
    && chown -R www-data:www-data storage bootstrap/cache \
    && rm -f .env
COPY docker/entrypoint.sh /usr/local/bin/warta-entrypoint
USER www-data
EXPOSE 9000
# Last layer: the commit SHA changes every build, so it must not invalidate the layers above.
ARG REVISION=local
ENV APP_REVISION=$REVISION
ENTRYPOINT ["warta-entrypoint"]
CMD ["php-fpm", "--nodaemonize"]
