<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Admin;
use App\Models\Merchant;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class AdminMerchantController extends Controller
{
    public function index(Request $request)
    {
        if (! ($request->user() instanceof Admin)) {
            return response()->json(['message' => 'Admin access only.'], 403);
        }

        return response()->json(['merchants' => Merchant::orderBy('name')->paginate(8)]);
    }

    public function store(Request $request)
    {
        if (! ($request->user() instanceof Admin)) {
            return response()->json(['message' => 'Admin access only.'], 403);
        }

        $merchant = Merchant::create($this->validatedData($request));

        return response()->json(['message' => 'Merchant created successfully.', 'merchant' => $merchant], 201);
    }

    public function update(Request $request, Merchant $merchant)
    {
        if (! ($request->user() instanceof Admin)) {
            return response()->json(['message' => 'Admin access only.'], 403);
        }

        $merchant->update($this->validatedData($request));

        return response()->json(['message' => 'Merchant updated successfully.', 'merchant' => $merchant->refresh()]);
    }

    public function destroy(Request $request, Merchant $merchant)
    {
        if (! ($request->user() instanceof Admin)) {
            return response()->json(['message' => 'Admin access only.'], 403);
        }

        if ($merchant->adCampaigns()->exists() || $merchant->publicBoardItems()->exists()) {
            return response()->json([
                'message' => 'This merchant is linked to campaigns or public board items. Set its status to inactive instead of deleting it.',
            ], 409);
        }

        $merchant->delete();

        return response()->json(['message' => 'Merchant deleted successfully.']);
    }

    private function validatedData(Request $request): array
    {
        return $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'website_url' => ['nullable', 'url', 'max:255'],
            'logo_path' => ['nullable', 'string', 'max:255'],
            'contact_email' => ['nullable', 'email', 'max:255'],
            'city' => ['nullable', 'string', 'max:100'],
            'country' => ['nullable', 'string', 'max:100'],
            'latitude' => ['nullable', 'numeric', 'between:-90,90'],
            'longitude' => ['nullable', 'numeric', 'between:-180,180'],
            'status' => ['required', Rule::in(['active', 'inactive'])],
        ]);
    }
}
