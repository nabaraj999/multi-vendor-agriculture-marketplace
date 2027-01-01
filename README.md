# Multi-Vendor Agriculture Marketplace

BCA 8th semester project: Farmer → Cooperative → Buyer marketplace.
One Laravel 12 project with React inside it (`resources/js`), using MySQL.

## Setup

Requires PHP 8.2+, Composer, Node 20+ and MySQL (XAMPP works).

1. Start MySQL and create the databases `agri_marketplace` and `agri_marketplace_test`.
2. `composer install` and `npm install`
3. Copy `.env.example` to `.env`, then `php artisan key:generate`
4. `php artisan migrate --seed`
5. `php artisan storage:link` (so uploaded product photos show)

## Run

`php artisan serve` and, in a second terminal, `npm run dev`. Open http://localhost:8000.

Demo accounts (local only, password `password`): `admin@example.com`,
`cooperative@example.com`, `farmer@example.com`, `buyer@example.com`.

## Test

`php artisan test`

## Increments

1. **Done:** roles and login, cooperative approval, farmer verification, produce listings and search.
2. Buyer demand, orders, order tracking, ratings, cash on delivery.
3. Price history and moving averages (7 and 30 days).
4. Gale-Shapley matching.
5. Item-based collaborative filtering.
6. Dijkstra delivery routing with Leaflet and OpenStreetMap.
7. Complaints, reports, sandbox payment.
