<?php

namespace Tests\Feature;

use Illuminate\Support\Facades\DB;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\Fixtures\ScreenerDb;
use Tests\TestCase;

class ScreenerPagesTest extends TestCase
{
    private function useDb(string $path): void
    {
        config(['database.connections.screener.database' => $path]);
        DB::purge('screener');
    }

    protected function setUp(): void
    {
        parent::setUp();
        $this->useDb(ScreenerDb::create());
    }

    public function test_method_page_renders(): void
    {
        $this->get('/method')->assertOk()->assertInertia(fn (Assert $p) => $p->component('method')->has('meta'));
    }

    public function test_changes_redirects_home(): void
    {
        $this->get('/changes')->assertStatus(301)->assertRedirect('/');
    }

    public function test_search_exact_code_redirects(): void
    {
        $this->get('/search?q=%20essa%20')->assertRedirect('/stock/ESSA');
        $this->get('/search?q=zzz')->assertOk()->assertInertia(fn (Assert $p) => $p->component('search'));
    }

    public function test_stock_page_has_history(): void
    {
        $this->get('/stock/ESSA')->assertOk()->assertInertia(fn (Assert $p) => $p
            ->component('stock')
            ->has('history', 5)
            ->where('history.0.date', '2026-11-20')
            ->where('history.4.date', '2026-11-26'));
    }

    public function test_home_has_top_ten_and_changes(): void
    {
        $this->get('/')->assertOk()->assertInertia(fn (Assert $p) => $p
            ->component('home')
            ->has('top', 3)
            ->where('top.0.code', 'ESSA')
            ->has('entered', 1)
            ->where('left.0.code', 'ZZZZ')
            ->has('busy'));
    }

    public function test_pages_render_without_database(): void
    {
        $this->useDb(sys_get_temp_dir().'/does-not-exist-'.uniqid().'.sqlite');
        foreach (['/', '/list', '/method'] as $url) {
            $this->get($url)->assertOk();
        }
    }

    public function test_pages_render_with_old_snapshot(): void
    {
        $this->useDb(ScreenerDb::create([
            'data_date' => '2026-11-26', 'notes' => [], 'entered' => [], 'left' => [],
            'market' => [], 'counts' => ['checked' => 4, 'passing' => 3, 'scored' => 3], 'typical' => [],
        ], withPrices: false));
        foreach (['/', '/list', '/method', '/stock/ESSA'] as $url) {
            $this->get($url)->assertOk();
        }
    }
}
