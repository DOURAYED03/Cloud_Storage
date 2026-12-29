# Cloud Storage — Backend

PHP backend for the Cloud Storage application, built with CodeIgniter 4.

## Requirements

- PHP 8.2 or newer
- Composer
- MySQL or MariaDB
- PHP extensions: `intl`, `mbstring`, and `mysqli`

## Installation

```bash
composer install
cp env .env
```

Edit `.env` to set the local base URL and database connection. Do not commit the generated `.env` file or real credentials.

## Run locally

```bash
php spark serve
```

For production, point the web server document root to this application's `public/` directory, not the project root.

## Unit tests

```bash
vendor/bin/phpunit --configuration phpunit.dist.xml tests/unit
```

The manual cross-tenant integration test needs a running application, a disposable database, and dedicated test accounts. Provide credentials through environment variables.
