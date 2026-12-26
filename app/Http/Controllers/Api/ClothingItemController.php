<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Models\ClothingItem;
use App\Models\User;
use App\Support\WardrobeCategories;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class ClothingItemController extends Controller
{
    private function user(Request $request): User
    {
        $user = $request->user('web');
        abort_unless($user instanceof User, 403, 'User access only.');

        return $user;
    }

    private function itemData(ClothingItem $item): array
    {
        return [
            'id' => (string) $item->id,
            'name' => $item->name,
            'category' => WardrobeCategories::label($item->category?->name ?? 'Other'),
            'color' => $item->color ?? '',
            'worn' => (int) $item->wear_count,
            'added' => $item->created_at?->timestamp ?? now()->timestamp,
            'isNew' => $item->created_at?->greaterThanOrEqualTo(now()->subDays(7)) ?? false,
            'is_favorite' => (bool) $item->is_favorite,
            'img' => $item->image_path ? asset('storage/'.$item->image_path) : '',
            'season' => $item->season,
            'notes' => $item->notes,
            'original_image_url' => $item->original_image_path
                ? asset('storage/'.$item->original_image_path)
                : null,
        ];
    }

    public function index(Request $request)
    {
        $items = $this->user($request)->clothingItem()
            ->with('category')
            ->latest()
            ->get()
            ->map(fn (ClothingItem $item) => $this->itemData($item));

        return response()->json(['items' => $items]);
    }

    public function show(Request $request, int $clothingItem)
    {
        $item = $this->user($request)->clothingItem()
            ->with('category')
            ->findOrFail($clothingItem);

        return response()->json(['item' => $this->itemData($item)]);
    }

    public function prepare(Request $request)
    {
        $validated = $request->validate([
            'image' => ['required', 'image', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
        ]);

        $apiKey = config('services.gemini.api_key');
        if (! $apiKey) {
            return response()->json(['message' => 'AI photo editing is not configured. Please contact support.'], 503);
        }

        /** @var UploadedFile $image */
        $image = $validated['image'];
        $prompt = 'Create one photorealistic professional online-store product photo from the fashion item in the reference image. Match this product-photo style: show one complete item by itself, front-facing, upright, centered, and clearly separated from the background. Present the garment naturally and clearly, preserving its original appearance. Preserve the source item faithfully: exact silhouette, proportions, color, fabric or material texture, pattern, seams, hems, pockets, buttons, zippers, handles, soles, and other visible details. Do not redesign, embellish, recolor, or invent logos or details. Include the complete item with a small even margin; do not crop any part. Use a seamless pale neutral-gray background, soft even studio lighting, natural material detail, and a subtle realistic contact shadow directly beneath the item. No props, extra objects, decorative effects, labels, or text.';

        try {
            set_time_limit(180);
            $response = Http::timeout(150)
                ->withHeaders([
                    'x-goog-api-key' => $apiKey,
                    'Api-Revision' => '2026-05-20',
                ])
                ->post('https://generativelanguage.googleapis.com/v1beta/interactions', [
                    'model' => config('services.gemini.image_model', 'gemini-nano-banana-3'),
                    'input' => [
                        ['type' => 'text', 'text' => $prompt],
                        [
                            'type' => 'image',
                            'mime_type' => $image->getMimeType(),
                            'data' => base64_encode(file_get_contents($image->getRealPath())),
                        ],
                    ],
                    'response_format' => [
                        'type' => 'image',
                        'mime_type' => 'image/jpeg',
                        'background' => 'opaque',
                        'aspect_ratio' => '4:5',
                        'image_size' => '1K',
                    ],
                    'store' => false,
                    'stream' => false,
                ]);
        } catch (\Throwable $exception) {
            report($exception);

            return response()->json(['message' => 'The AI could not prepare this clothing photo. Please try again.'], 502);
        }

        if (! $response->successful()) {
            $providerMessage = $response->json('error.message');
            report(new \RuntimeException(
                'Gemini clothing image edit failed with HTTP '.$response->status().': '.
                (is_string($providerMessage) ? Str::limit($providerMessage, 400) : 'No provider detail returned.')
            ));

            if ($response->status() === 429) {
                return response()->json([
                    'message' => 'This photo was not rejected. Gemini image editing is currently blocked by a quota or rate limit. Check the Gemini image model limits and billing, then try again.',
                ], 503);
            }

            if ($response->status() === 402) {
                return response()->json([
                    'message' => 'This photo was not rejected. Gemini image editing needs an active billing plan or available credits. Check the Gemini API billing settings, then try again.',
                ], 503);
            }

            return response()->json(['message' => 'The AI could not prepare this clothing photo. Please try again.'], 502);
        }

        foreach ($response->json('steps', []) as $step) {
            if (($step['type'] ?? null) !== 'model_output') {
                continue;
            }

            foreach ($step['content'] ?? [] as $content) {
                if (($content['type'] ?? null) !== 'image' || empty($content['data'])) {
                    continue;
                }

                $bytes = base64_decode($content['data'], true);
                $mimeType = $content['mime_type'] ?? 'image/jpeg';
                $isJpeg = $mimeType === 'image/jpeg' && str_starts_with((string) $bytes, "\xFF\xD8\xFF");
                $isPng = $mimeType === 'image/png' && str_starts_with((string) $bytes, "\x89PNG\r\n\x1A\n");
                if ($bytes === false || (! $isJpeg && ! $isPng)) {
                    continue;
                }

                return response($bytes, 200, [
                    'Content-Type' => $mimeType,
                    'Cache-Control' => 'no-store',
                ]);
            }
        }

        return response()->json(['message' => 'The AI did not return a usable clothing photo. Please try again.'], 502);
    }

    public function store(Request $request)
    {
        $user = $this->user($request);
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'category' => ['required', Rule::in(WardrobeCategories::acceptedNames())],
            'color' => ['nullable', 'string', 'max:60'],
            'image' => ['required', 'image', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
            'processed_image' => ['nullable', 'image', 'mimes:jpg,jpeg,png', 'max:5120'],
        ]);

        $categoryName = WardrobeCategories::storageName($validated['category']);
        $category = Category::firstOrCreate(
            ['slug' => Str::slug($categoryName)],
            ['name' => $categoryName]
        );

        /** @var UploadedFile $uploadedImage */
        $uploadedImage = $validated['image'];
        $originalPath = null;
        $imagePath = null;
        try {
            $originalPath = $uploadedImage->store('clothing-items/'.$user->id.'/originals', 'public');
            $imagePath = $originalPath;
            $processedUpload = $validated['processed_image'] ?? null;
            if ($processedUpload instanceof UploadedFile) {
                $imagePath = $processedUpload->store('clothing-items/'.$user->id.'/processed', 'public');
            }
            $item = $user->clothingItem()->create([
                'category_id' => $category->id,
                'name' => trim($validated['name']),
                'color' => $validated['color'] ?? null,
                'image_path' => $imagePath,
                'original_image_path' => $originalPath,
            ]);
        } catch (\Throwable $exception) {
            Storage::disk('public')->delete(array_unique(array_filter([$originalPath, $imagePath])));
            throw $exception;
        }

        return response()->json([
            'message' => 'Item added to your closet.',
            'image_processed' => $imagePath !== $originalPath,
            'image_processing_status' => $imagePath !== $originalPath ? 'processed' : 'failed',
            'item' => $this->itemData($item->load('category')),
        ], 201);
    }

    public function update(Request $request, int $clothingItem)
    {
        $user = $this->user($request);
        $item = $user->clothingItem()->findOrFail($clothingItem);
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'category' => ['required', Rule::in(WardrobeCategories::acceptedNames())],
            'color' => ['nullable', 'string', 'max:60'],
            'image' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
            'processed_image' => ['nullable', 'image', 'mimes:jpg,jpeg,png', 'max:5120'],
        ]);
        // A prepared image is optional, but must always accompany its original.
        if ($request->hasFile('processed_image') && ! $request->hasFile('image')) {
            throw ValidationException::withMessages([
                'image' => 'The original photo is required when replacing a prepared photo.',
            ]);
        }
        $categoryName = WardrobeCategories::storageName($validated['category']);
        $category = Category::firstOrCreate(
            ['slug' => Str::slug($categoryName)],
            ['name' => $categoryName]
        );
        $oldPaths = array_unique(array_filter([$item->image_path, $item->original_image_path]));
        $newPaths = [];
        try {
            $attributes = [
                'name' => trim($validated['name']),
                'category_id' => $category->id,
                'color' => $validated['color'] ?? null,
            ];
            if ($request->hasFile('image')) {
                $original = $validated['image']->store('clothing-items/'.$user->id.'/originals', 'public');
                $newPaths[] = $original;
                $image = $original;
                if ($request->hasFile('processed_image')) {
                    $image = $validated['processed_image']->store('clothing-items/'.$user->id.'/processed', 'public');
                    $newPaths[] = $image;
                }
                $attributes += [
                    'image_path' => $image,
                    'original_image_path' => $original,
                    'visual_embedding' => null,
                    'visual_model_version' => null,
                ];
            }
            $item->update($attributes);
        } catch (\Throwable $exception) {
            Storage::disk('public')->delete($newPaths);
            throw $exception;
        }
        if ($newPaths) {
            Storage::disk('public')->delete(array_diff($oldPaths, $newPaths));
        }

        return response()->json([
            'message' => 'Item updated.',
            'image_processed' => $item->image_path !== $item->original_image_path,
            'item' => $this->itemData($item->load('category')),
        ]);
    }

    public function favorite(Request $request, int $clothingItem)
    {
        $validated = $request->validate(['is_favorite' => ['required', 'boolean']]);
        $item = $this->user($request)->clothingItem()->findOrFail($clothingItem);
        $item->update(['is_favorite' => $validated['is_favorite']]);

        return response()->json(['message' => 'Favorite saved.', 'is_favorite' => $item->is_favorite]);
    }

    public function worn(Request $request, int $clothingItem)
    {
        $item = $this->user($request)->clothingItem()->findOrFail($clothingItem);
        $item->increment('wear_count');

        return response()->json(['message' => 'Wear logged.', 'worn' => (int) $item->wear_count]);
    }

    public function destroy(Request $request, int $clothingItem)
    {
        $item = $this->user($request)->clothingItem()->findOrFail($clothingItem);
        $paths = array_unique(array_filter([$item->image_path, $item->original_image_path]));
        $item->delete();
        Storage::disk('public')->delete($paths);

        return response()->json(['message' => 'Item removed from your closet.']);
    }
}
