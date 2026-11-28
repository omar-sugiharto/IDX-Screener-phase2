# IDX Screener website (Laravel + React)

The website shows what the daily Python screener (the folder above this one) finds.
Python downloads the data and scores every stock each weekday at 18:00 and saves the
results in `..\data\idx.sqlite`. This Laravel + React app only reads those results.

## First time

1. Install [Laravel Herd](https://herd.laravel.com) (free). It provides PHP, Composer and Node.js.
2. Double-click `setup-web.bat`.

## Every time

Double-click `start-web.bat`, then open http://localhost:8000.
While it runs, edits to the pages appear in the browser straight away.

## Where things are

| What                          | Where                                                                              |
| ----------------------------- | ---------------------------------------------------------------------------------- |
| Page addresses                | `routes/web.php`                                                                   |
| Data reading                  | `app/Services/ScreenerData.php`                                                    |
| Passing data to pages         | `app/Http/Controllers/ScreenerController.php`                                      |
| Pages (React)                 | `resources/js/pages/home.tsx`, `list.tsx`, `method.tsx`, `stock.tsx`, `search.tsx` |
| Table, bars, charts, tags     | `resources/js/components/screener/`                                                |
| Verdict rules and wording     | `resources/js/lib/screener.ts`                                                     |
| Page frame (header, menu)     | `resources/js/layouts/site-layout.tsx`                                             |
| Location of the screener data | `SCREENER_DB` in `.env`                                                            |

Login, registration and account settings from Laravel's starter kit are still included
(`/login`, `/register`) for future features such as watchlists. The public pages don't need them.
