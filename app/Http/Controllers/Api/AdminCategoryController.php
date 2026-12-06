<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Models\Admin;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use App\Models\ClothingItem;
class AdminCategoryController extends Controller
{
    public function index(Request $request)
    {
        if(! ($request->user() instanceof Admin))
            {
            return response()->json(['message' => 'Admin access only.'], 403);
        }
        return response()->json([
            'categories' => Category::orderBy('name')->paginate(8),
        ]);
    }

    public function store(Request $request)
    {
        if (! ($request->user() instanceof Admin))
        {
            return response()->json(['message' => 'Admin access only.'], 403);
        }
        $data = $request->validate([
            'name' => ['required', 'string', 'max:200'],
            'image_path' => ['nullable', 'string', 'max:255'],
        ]);

        $baseSlug = Str::slug($data['name']);
        if ($baseSlug === '') {
            $baseSlug = 'category';
        }

        $slug = $baseSlug;
        $suffix = 2;
        while (Category::where('slug', $slug)->exists()) {
            $slug = $baseSlug . '-' . $suffix;
            $suffix++;
        }

        $category = Category::create([
            'name' => $data['name'],
            'slug' => $slug,
            'image_path' => $data['image_path'] ?? null,
        ]);
        return response()->json([
            'message' => 'Category created successfully.',
            'category' => $category,
        ], 201);
    }


    public function update(Request $request, Category $category)
    {
        if(! ($request->user() instanceof Admin))
            {
            return response()->json(['message' => 'Admin access only.'], 403);
        }
        $data = $request->validate([
            'name'=> ['required', 'string', 'max:200'],
            'slug'=>[
                'required',
                'string',
                'max:200',
                'alpha_dash',
                Rule::unique('categories', 'slug')->ignore($category->id),
            ],
            'image_path' => ['nullable', 'string', 'max:255'],
        ]);
        $category->update($data);
        return response()->json([
            'message' => 'Category updated successfully.',
            'category' => $category,
        ]);

    }

    public function destroy(Request $request, Category $category)
    {
        if (! ($request->user() instanceof Admin)) {
            return response()->json(['message' => 'Admin access only.'], 403);
        }
        $categoryIsInUse = ClothingItem::where('category_id', $category->id)->exists();
        if($categoryIsInUse)
            {
            return response()->json([
                'message' => 'This category is assigned to clothing items and cannot be deleted.',
            ], 409);
        }
        $category->delete();
        return response()->json([
            'message' => 'Category deleted successfully.',
        ]);
            }

    }

    
