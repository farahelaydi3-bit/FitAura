<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Admin;
use App\Models\Plan;
use App\Models\Subscription;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;



class AdminPlanController extends Controller
{
    public function index(Request $request)
    {
        if(! ($request->user() instanceof Admin))
            {
            return response()->json(['message' => 'Admin access only.'], 403);
        }
        return response()->json([
            'plans' => Plan::orderBy('price_monthly')->paginate(8),
        ]);
    }
    public function store(Request $request)
    {
        if (! ($request->user() instanceof Admin)) {
            return response()->json(['message' => 'Admin access only.'], 403);
        }
        $data = $request->validate([
            'name' => ['required', 'string', 'max:200'],
            'price_monthly' => ['required', 'numeric', 'min:0'],
            'currency' => ['required', 'string', 'size:3'],
            'max_items' => ['nullable', 'integer', 'min:1'],
            'max_saved_outfits' => ['nullable', 'integer', 'min:1'],
            'is_active' => ['required', 'boolean'],
        ]);
        $baseSlug = Str::slug($data['name']);
        if ($baseSlug === '') {
            $baseSlug = 'plan';
        }

        $slug = $baseSlug;
        $suffix = 2;
        while (Plan::where('slug', $slug)->exists()) {
            $slug = $baseSlug . '-' . $suffix;
            $suffix++;
        }

        $plan = Plan::create(
            [
                'name' => $data['name'],
                'slug' => $slug,
                'price_monthly' => $data['price_monthly'],
                'currency' => $data['currency'],
                'max_items' => $data['max_items'] ?? null,
                'max_saved_outfits' => $data['max_saved_outfits'] ?? null,
                'is_active' => $data['is_active']
            ]
        );
        return response()->json([
            'message' => 'Plan created successfully.',
            'plan' => $plan,
        ], 201);
    }

    public function update(Request $request, Plan $plan)
    {
        if (! ($request->user() instanceof Admin)) {
            return response()->json(['message' => 'Admin access only.'], 403);
        }
        $data=$request->validate([
            'name' => ['required', 'string', 'max:200'],
            'price_monthly' => ['required', 'numeric', 'min:0'],
            'currency' => ['required', 'string', 'size:3'],
            'max_items' => ['nullable', 'integer', 'min:1'],
            'max_saved_outfits' => ['nullable', 'integer', 'min:1'],
            'is_active' => ['required', 'boolean'],
            'slug' => [
                'required',
                'string',
                'max:200',
                'alpha_dash',
                Rule::unique('plans', 'slug')->ignore($plan->id),
            ],
        ]);
        $plan->update($data);
        return response()->json([
            'message' => 'Plan updated successfully.',
            'plan' => $plan,
        ]);
    }
    public function destroy(Request $request, Plan $plan)
    {
        if (! ($request->user() instanceof Admin)) {
            return response()->json(['message' => 'Admin access only.'], 403);
        }

        $hasSubscriptions = Subscription::where('plan_id', $plan->id)->exists();

        if ($hasSubscriptions) {
            return response()->json([
                'message' => 'This plan has subscriptions. Deactivate it instead of deleting it.',
            ], 409);
        }

        $plan->delete();

        return response()->json([
            'message' => 'Plan deleted successfully.',
        ]);
    }
}

