# Cloud Storage

A full-stack cloud-storage web application with a React frontend and a CodeIgniter 4 backend.

[![Cloud Storage CI](https://github.com/DOURAYED03/Cloud_Storage/actions/workflows/ci.yml/badge.svg)](https://github.com/DOURAYED03/Cloud_Storage/actions/workflows/ci.yml)

## Overview

The repository contains two independently configured applications:

- **Frontend** — React and Vite user interface.
- **Backend** — PHP 8.2+ application built with CodeIgniter 4, Composer and MySQL/MariaDB.

The frontend and backend have separate dependency manifests and can be developed independently.

## Technology stack

| Area | Technologies |
|---|---|
| Frontend | React 18, TypeScript, Vite |
| UI | Material UI, Radix UI, Tailwind CSS |
| Backend | PHP 8.2+, CodeIgniter 4 |
| Database | MySQL / MariaDB |
| Backend dependencies | Composer |
| Frontend dependencies | npm |
| Automation | GitHub Actions |

## Repository structure

```text
.
├── .github/
│   └── workflows/
│       └── ci.yml
├── Cloud Storage Web App UI/   # React + Vite frontend
└── cloud-storage/              # CodeIgniter 4 backend
    ├── app/
    ├── public/
    ├── storage/
    ├── tests/
    ├── composer.json
    └── env
```

## Getting started

### Prerequisites

- Node.js 20 or newer and npm
- PHP 8.2 or newer
- Composer
- MySQL or MariaDB
- PHP extensions required by CodeIgniter 4, including `intl`, `mbstring`, and `mysqli`

### 1. Clone the repository

```bash
git clone https://github.com/DOURAYED03/Cloud_Storage.git
cd Cloud_Storage
```

### 2. Start the frontend

```bash
cd "Cloud Storage Web App UI"
npm ci
npm run dev
```

Create a production build with:

```bash
npm run build
```

### 3. Configure and start the backend

From the repository root:

```bash
cd cloud-storage
composer install
cp env .env
```

Edit `.env` and configure the application URL and database connection for your local environment. Create/configure the required database before running the application.

Start the CodeIgniter development server:

```bash
php spark serve
```

For production, configure the web server document root to point to the backend's `public/` directory. Do not expose the project root.

## Tests

Run the database-independent backend unit tests from `cloud-storage/`:

```bash
vendor/bin/phpunit --configuration phpunit.dist.xml tests/unit
```

The manual cross-tenant integration test requires a running backend, a disposable test database, and two dedicated test accounts. Supply its credentials through environment variables; never place real credentials in source code.

## Continuous integration

GitHub Actions runs on pull requests targeting `main` and on pushes to `main`.

The workflow checks:

- Frontend dependency installation with `npm ci` and a Vite production build.
- Backend Composer configuration and dependency installation.
- Database-independent PHPUnit unit tests.

Database-backed integration tests are not run automatically because they require a separately provisioned test database and test accounts.

## Security and data handling

- Never commit `.env` files, credentials, API keys, session cookies, or private keys.
- Keep uploaded user files and local runtime data out of Git. The `cloud-storage/storage/uploads/` directory is intended for runtime uploads, not repository content.
- Use dedicated disposable accounts and a non-production database for integration tests.
- Configure the backend web server to serve only the `public/` directory.
- Review dependencies and security advisories before deploying.

## License

Check the license files and third-party dependency licenses before redistributing or deploying this project.
