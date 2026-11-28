<?php

namespace App\Http\Controllers;

use App\Services\ScreenerData;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

/**
 * The public pages: Market (home), All stocks, How we score, one page per stock, and search.
 * Each page is a React component in resources/js/pages/.
 */
class ScreenerController extends Controller
{
    public function __construct(private ScreenerData $data) {}

    public function home(): Response
    {
        $ranked = $this->data->ranked();
        $meta = $this->data->meta();

        return Inertia::render('home', [
            ...$this->common(),
            'top' => array_slice($ranked, 0, 10),
            'entered' => $this->data->refs($meta['entered'] ?? []),
            'left' => $this->data->refs($meta['left'] ?? []),
            'busy' => $this->data->busy(5),
        ]);
    }

    public function list(): Response
    {
        return Inertia::render('list', [
            ...$this->common(),
            'stocks' => $this->data->ranked(),
        ]);
    }

    /** "How we score": the method, formulas, thresholds and sources. */
    public function method(): Response
    {
        return Inertia::render('method', $this->common());
    }

    public function stock(string $code): Response
    {
        $stock = $this->data->find($code);
        abort_if($stock === null && $this->data->available(), 404);

        $ranked = array_column($this->data->ranked(), 'code');
        $position = $stock ? array_search($stock['code'], $ranked, true) : false;

        return Inertia::render('stock', [
            ...$this->common(),
            'stock' => $stock,
            'rank' => $position === false ? null : $position + 1,
            'history' => $stock ? $this->data->priceHistory($stock['code']) : [],
        ]);
    }

    public function search(Request $request): Response|RedirectResponse
    {
        $q = (string) $request->query('q', '');

        // Typing an exact stock code goes straight to that stock.
        $exact = $this->data->find(trim($q));
        if ($exact !== null) {
            return redirect('/stock/'.$exact['code']);
        }

        return Inertia::render('search', [
            ...$this->common(),
            'q' => $q,
            'results' => $this->data->search($q),
        ]);
    }

    /** @return array<string, mixed> */
    private function common(): array
    {
        return [
            'available' => $this->data->available(),
            'meta' => $this->data->meta(),
        ];
    }
}
