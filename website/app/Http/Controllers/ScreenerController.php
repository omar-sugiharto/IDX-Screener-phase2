<?php

namespace App\Http\Controllers;

use App\Services\ScreenerData;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

/**
 * The public pages: Home, Today's list, What changed, one page per stock, and search.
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
            'top' => array_slice($ranked, 0, 5),
            'entered' => $this->data->refs($meta['entered'] ?? []),
            'risers' => $this->data->movers('up', 3),
            'fallers' => $this->data->movers('down', 3),
            'busy' => $this->data->busy(3),
        ]);
    }

    public function list(): Response
    {
        return Inertia::render('list', [
            ...$this->common(),
            'stocks' => $this->data->ranked(),
        ]);
    }

    public function changes(): Response
    {
        $meta = $this->data->meta();

        return Inertia::render('changes', [
            ...$this->common(),
            'entered' => $this->data->refs($meta['entered'] ?? []),
            'left' => $this->data->refs($meta['left'] ?? []),
            'risers' => $this->data->movers('up', 5),
            'fallers' => $this->data->movers('down', 5),
            'busy' => $this->data->busy(5),
        ]);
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
        ]);
    }

    public function search(Request $request): Response
    {
        $q = (string) $request->query('q', '');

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
