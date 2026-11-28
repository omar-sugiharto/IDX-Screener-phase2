<?php

namespace Tests\Fixtures;

use PDO;

/** Builds a small screener database (the file the Python screener writes) for tests. */
class ScreenerDb
{
    /** @param  array<string, mixed>|null  $meta  null = the default meta below */
    public static function create(?array $meta = null, bool $withPrices = true): string
    {
        $path = tempnam(sys_get_temp_dir(), 'screener').'.sqlite';
        $db = new PDO("sqlite:$path");
        $db->exec('CREATE TABLE web_snapshot (key TEXT PRIMARY KEY, value TEXT, updated_at TEXT)');

        $stock = fn (string $code, float $score, bool $passes = true) => [
            'code' => $code, 'name' => "PT $code Tbk", 'close' => 1000.0, 'chg_1d' => 0.01,
            'passes' => $passes, 'fail_reason' => $passes ? null : 'low liquidity', 'score' => $score,
            'vol_ratio' => 3.0, 'sector' => 'Industrials', 'flags' => '',
        ];
        $stocks = [$stock('ESSA', 80), $stock('BBRI', 70), $stock('PTBA', 60), $stock('ZZZZ', 10, false)];
        $meta ??= [
            'data_date' => '2026-11-26', 'prev_date' => '2026-11-25', 'notes' => [],
            'entered' => ['ESSA'], 'left' => ['ZZZZ'], 'spike_ratio' => 2.0,
            'market' => ['ihsg_close' => 7000.0, 'ihsg_chg' => 0.01, 'up' => 1, 'down' => 1, 'unchanged' => 1],
            'counts' => ['checked' => 4, 'passing' => 3, 'scored' => 3],
            'typical' => [],
            'ihsg_history' => [['date' => '2026-11-25', 'close' => 6950.0], ['date' => '2026-11-26', 'close' => 7000.0]],
            'thresholds' => ['min_price' => 50, 'min_avg_value_idr' => 10000000000],
        ];
        $ins = $db->prepare('INSERT INTO web_snapshot VALUES (?, ?, ?)');
        $ins->execute(['meta', json_encode($meta), '2026-11-26']);
        $ins->execute(['stocks', json_encode($stocks), '2026-11-26']);

        if ($withPrices) {
            $db->exec('CREATE TABLE prices (code TEXT, date TEXT, open REAL, high REAL, low REAL, close REAL, volume REAL)');
            $p = $db->prepare('INSERT INTO prices VALUES (?, ?, 0, 0, 0, ?, 0)');
            foreach (['2026-11-24', '2026-11-20', '2026-11-26', '2026-11-21', '2026-11-25'] as $i => $d) {
                $p->execute(['ESSA', $d, 800 + $i]);
            }
            $p->execute(['BBRI', '2026-11-26', 4000]);
        }

        return $path;
    }
}
