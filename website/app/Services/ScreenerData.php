<?php

namespace App\Services;

use Illuminate\Support\Facades\DB;
use Throwable;

/**
 * Reads the latest screening results.
 *
 * The Python screener (the separate IDX-Screener folder) downloads prices and
 * financial statements every weekday at 18:00, scores every stock and saves the
 * result in its SQLite file, table `web_snapshot`:
 *   - key "meta":   date, market summary, counts, "typical stock" figures, changes
 *   - key "stocks": one record per stock (price, scores, flags, report-card checks)
 *
 * The path to that file is SCREENER_DB in .env (connection "screener" in
 * config/database.php). This class only reads it; it never writes.
 */
class ScreenerData
{
    /** @var array<string, mixed>|null */
    private ?array $meta = null;

    /** @var array<string, array<string, mixed>> stocks keyed by code */
    private array $stocks = [];

    private bool $loaded = false;

    public function available(): bool
    {
        $this->load();

        return $this->meta !== null;
    }

    /** @return array<string, mixed> */
    public function meta(): array
    {
        $this->load();

        return $this->meta ?? [];
    }

    /** @return array<string, mixed>|null */
    public function find(string $code): ?array
    {
        $this->load();

        return $this->stocks[strtoupper($code)] ?? null;
    }

    /**
     * Stocks that passed every check and have a score, best first.
     *
     * @return list<array<string, mixed>>
     */
    public function ranked(): array
    {
        $this->load();
        $list = array_values(array_filter(
            $this->stocks,
            fn (array $s) => ($s['passes'] ?? false) && $s['score'] !== null,
        ));
        usort($list, fn (array $a, array $b) => $b['score'] <=> $a['score']);

        return $list;
    }

    /**
     * Daily closing prices of one stock, oldest first (for its price chart).
     * Reads the `prices` table that the Python screener keeps (about one year).
     *
     * @return list<array{date: string, close: float}>
     */
    public function priceHistory(string $code, int $days = 260): array
    {
        try {
            $rows = DB::connection('screener')->table('prices')
                ->where('code', strtoupper($code))
                ->orderByDesc('date')
                ->limit($days)
                ->get(['date', 'close']);
        } catch (Throwable $e) {
            return [];
        }

        return $rows->reverse()->values()
            ->filter(fn ($r) => $r->close !== null)
            ->map(fn ($r) => ['date' => substr((string) $r->date, 0, 10), 'close' => (float) $r->close])
            ->values()->all();
    }

    /**
     * Passing stocks that traded far more than usual today.
     *
     * @return list<array<string, mixed>>
     */
    public function busy(int $limit): array
    {
        $this->load();
        $ratio = (float) ($this->meta['spike_ratio'] ?? 2.0);
        $list = array_values(array_filter(
            $this->stocks,
            fn (array $s) => ($s['passes'] ?? false) && ($s['vol_ratio'] ?? 0) >= $ratio,
        ));
        usort($list, fn (array $a, array $b) => $b['vol_ratio'] <=> $a['vol_ratio']);

        return array_slice($list, 0, $limit);
    }

    /**
     * Code and name for a list of codes (for "joined" / "dropped off" lists).
     *
     * @param  list<string>  $codes
     * @return list<array{code: string, name: string|null}>
     */
    public function refs(array $codes): array
    {
        $this->load();

        return array_map(fn (string $c) => [
            'code' => $c,
            'name' => $this->stocks[$c]['name'] ?? null,
        ], $codes);
    }

    /**
     * Find stocks by code or company name.
     *
     * @return list<array<string, mixed>>
     */
    public function search(string $query, int $limit = 30): array
    {
        $this->load();
        $q = mb_strtolower(trim($query));
        if ($q === '') {
            return [];
        }
        $hits = [];
        foreach ($this->stocks as $s) {
            $code = mb_strtolower($s['code']);
            $name = mb_strtolower((string) ($s['name'] ?? ''));
            $rank = match (true) {
                $code === $q => 0,
                str_starts_with($code, $q) => 1,
                str_contains($name, $q) => 2,
                str_contains($code, $q) => 3,
                default => null,
            };
            if ($rank !== null) {
                $hits[] = [$rank, $s];
            }
        }
        usort($hits, fn ($a, $b) => [$a[0], $a[1]['code']] <=> [$b[0], $b[1]['code']]);

        return array_map(fn ($h) => $h[1], array_slice($hits, 0, $limit));
    }

    private function load(): void
    {
        if ($this->loaded) {
            return;
        }
        $this->loaded = true;

        try {
            $rows = DB::connection('screener')->table('web_snapshot')->pluck('value', 'key');
        } catch (Throwable $e) {
            report($e);

            return;
        }

        $meta = json_decode((string) ($rows['meta'] ?? ''), true);
        $stocks = json_decode((string) ($rows['stocks'] ?? ''), true);
        if (! is_array($meta) || ! is_array($stocks)) {
            return;
        }

        $this->meta = $meta;
        foreach ($stocks as $s) {
            if (is_array($s) && isset($s['code'])) {
                $this->stocks[strtoupper((string) $s['code'])] = $s;
            }
        }
    }
}
