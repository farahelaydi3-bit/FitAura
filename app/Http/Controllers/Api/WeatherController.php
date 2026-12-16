<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Validation\Rule;
use Throwable;

class WeatherController extends Controller
{
    private function user(Request $request): User
    {
        $user = $request->user('web');
        abort_unless($user instanceof User, 403, 'User access only.');

        return $user;
    }

    public function locations(Request $request)
    {
        $query = trim((string) $request->query('q', ''));
        validator(['q' => $query], ['q' => ['required', 'string', 'min:2', 'max:100']])->validate();
        $key = mb_strtolower($query);

        try {
            $results = Cache::remember('weather:geocode:ar:'.$key, now()->addDay(), function () use ($query) {
                $params = ['name' => $query, 'count' => 6, 'language' => 'ar', 'format' => 'json'];
                if ($apiKey = config('services.open_meteo.api_key')) {
                    $params['apikey'] = $apiKey;
                }

                return Http::acceptJson()->timeout(8)
                    ->get(config('services.open_meteo.geocoding_url'), $params)
                    ->throw()
                    ->json('results', []);
            });
        } catch (Throwable $exception) {
            report($exception);

            return response()->json(['message' => 'Unable to search for the location right now. Please try again.'], 503);
        }

        return response()->json([
            'results' => collect($results)->map(fn (array $place) => [
                'name' => $place['name'] ?? '',
                'admin1' => $place['admin1'] ?? null,
                'country' => $place['country'] ?? '',
                'country_code' => $place['country_code'] ?? null,
                'latitude' => $place['latitude'] ?? null,
                'longitude' => $place['longitude'] ?? null,
                'timezone' => $place['timezone'] ?? null,
            ])->values(),
        ]);
    }

    public function forecast(Request $request)
    {
        $user = $this->user($request);
        $validated = $request->validate([
            'latitude' => ['sometimes', 'numeric', 'between:-90,90'],
            'longitude' => ['sometimes', 'numeric', 'between:-180,180'],
            'temperature_unit' => ['sometimes', Rule::in(['C', 'F'])],
        ]);

        if (array_key_exists('latitude', $validated) xor array_key_exists('longitude', $validated)) {
            return response()->json(['message' => 'Both location coordinates are required.'], 422);
        }

        $latitude = (float) ($validated['latitude'] ?? $user->latitude);
        $longitude = (float) ($validated['longitude'] ?? $user->longitude);
        $unit = $validated['temperature_unit'] ?? $user->temperature_unit ?? 'C';

        if ($user->latitude === null && ! array_key_exists('latitude', $validated)) {
            return response()->json(['message' => 'Choose your location to view the weather.'], 422);
        }

        $cacheKey = sprintf('weather:forecast:%s:%s:%s', round($latitude, 3), round($longitude, 3), $unit);

        try {
            $weather = Cache::remember($cacheKey, now()->addMinutes(15), function () use ($latitude, $longitude, $unit) {
                $params = [
                    'latitude' => $latitude,
                    'longitude' => $longitude,
                    'current' => 'temperature_2m',
                    'daily' => 'temperature_2m_max,temperature_2m_min',
                    'temperature_unit' => $unit === 'F' ? 'fahrenheit' : 'celsius',
                    'wind_speed_unit' => 'kmh',
                    'timezone' => 'auto',
                    'forecast_days' => 7,
                ];
                if ($apiKey = config('services.open_meteo.api_key')) {
                    $params['apikey'] = $apiKey;
                }

                return Http::acceptJson()->timeout(8)
                    ->get(config('services.open_meteo.forecast_url'), $params)
                    ->throw()
                    ->json();
            });
        } catch (Throwable $exception) {
            report($exception);

            return response()->json(['message' => 'Unable to load the weather right now. Please try again.'], 503);
        }

        $current = $weather['current'] ?? [];
        $daily = $weather['daily'] ?? [];

        return response()->json([
            'source' => 'Open-Meteo',
            'source_url' => 'https://open-meteo.com/',
            'location' => [
                'city' => $user->city,
                'country' => $user->country,
                'timezone' => $weather['timezone'] ?? null,
            ],
            'temperature_unit' => $unit,
            'current' => [
                'temperature' => $current['temperature_2m'] ?? null,
            ],
            'daily' => collect($daily['time'] ?? [])->values()->map(fn ($date, $index) => [
                'date' => $date,
                'temperature_max' => $daily['temperature_2m_max'][$index] ?? null,
                'temperature_min' => $daily['temperature_2m_min'][$index] ?? null,
            ]),
            'updated_at' => now()->toIso8601String(),
        ])->header('Cache-Control', 'private, max-age=600');
    }

}
