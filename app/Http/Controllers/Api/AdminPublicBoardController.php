<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Admin;
use App\Models\PublicBoard;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class AdminPublicBoardController extends Controller
{
    public function index(Request $request)
    {
        if (! ($request->user() instanceof Admin)) {
            return response()->json(['message' => 'Admin access only.'], 403);
        }

        return response()->json([
            'boards' => PublicBoard::withCount('items')->latest()->paginate(8),
        ]);
    }

    public function store(Request $request)
    {
        if (! ($request->user() instanceof Admin)) {
            return response()->json(['message' => 'Admin access only.'], 403);
        }

        $data = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'cover_image' => ['nullable', 'string', 'max:255'],
            'occasion' => ['nullable', 'string', 'max:100'],
            'status' => ['required', Rule::in(['draft', 'published', 'archived'])],
        ]);

        $baseSlug = Str::slug($data['title']);
        if ($baseSlug === '') {
            $baseSlug = 'public-board';
        }
        $slug = $baseSlug;
        $suffix = 2;
        while (PublicBoard::where('slug', $slug)->exists()) {
            $slug = $baseSlug . '-' . $suffix;
            $suffix++;
        }

        $board = PublicBoard::create([
            'admin_id' => $request->user()->id,
            'title' => $data['title'],
            'slug' => $slug,
            'description' => $data['description'] ?? null,
            'cover_image' => $data['cover_image'] ?? null,
            'occasion' => $data['occasion'] ?? null,
            'status' => $data['status'],
            'published_at' => $data['status'] === 'published' ? now() : null,
        ]);
        $board->loadCount('items');

        return response()->json([
            'message' => 'Public board created successfully.',
            'board' => $board,
        ], 201);
    }

    public function update(Request $request, PublicBoard $board)
    {
        if (! ($request->user() instanceof Admin)) {
            return response()->json(['message' => 'Admin access only.'], 403);
        }

        $data = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'slug' => ['required', 'string', 'max:255', 'alpha_dash', Rule::unique('public_boards', 'slug')->ignore($board->id)],
            'description' => ['nullable', 'string'],
            'cover_image' => ['nullable', 'string', 'max:255'],
            'occasion' => ['nullable', 'string', 'max:100'],
            'status' => ['required', Rule::in(['draft', 'published', 'archived'])],
        ]);

        if ($data['status'] === 'published' && $board->published_at === null) {
            $data['published_at'] = now();
        } elseif ($data['status'] === 'draft') {
            $data['published_at'] = null;
        }

        $board->update($data);
        $board->loadCount('items');

        return response()->json([
            'message' => 'Public board updated successfully.',
            'board' => $board,
        ]);
    }

    public function destroy(Request $request, PublicBoard $board)
    {
        if (! ($request->user() instanceof Admin)) {
            return response()->json(['message' => 'Admin access only.'], 403);
        }

        $board->delete();

        return response()->json(['message' => 'Public board and its items deleted successfully.']);
    }
}
