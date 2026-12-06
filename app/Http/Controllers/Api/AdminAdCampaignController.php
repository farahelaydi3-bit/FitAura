<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Admin;
use App\Models\AdCampaign;
use App\Models\Merchant;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class AdminAdCampaignController extends Controller
{
    public function index(Request $request)
    {
        if (! ($request->user() instanceof Admin)) {
            return response()->json(['message' => 'Admin access only.'], 403);
        }

        return response()->json([
            'campaigns' => AdCampaign::with('merchant:id,name,status')
                ->latest()
                ->paginate(8),
            'merchants' => Merchant::orderBy('name')->get(['id', 'name', 'status']),
        ]);
    }

    public function store(Request $request)
    {
        if (! ($request->user() instanceof Admin)) {
            return response()->json(['message' => 'Admin access only.'], 403);
        }

        $data = $this->validatedData($request);
        $data['admin_id'] = $request->user()->id;
        $campaign = AdCampaign::create($data);
        $campaign->load('merchant:id,name,status');

        return response()->json([
            'message' => 'Campaign created successfully.',
            'campaign' => $campaign,
        ], 201);
    }

    public function update(Request $request, AdCampaign $campaign)
    {
        if (! ($request->user() instanceof Admin)) {
            return response()->json(['message' => 'Admin access only.'], 403);
        }

        $campaign->update($this->validatedData($request));
        $campaign->load('merchant:id,name,status');

        return response()->json([
            'message' => 'Campaign updated successfully.',
            'campaign' => $campaign,
        ]);
    }

    public function destroy(Request $request, AdCampaign $campaign)
    {
        if (! ($request->user() instanceof Admin)) {
            return response()->json(['message' => 'Admin access only.'], 403);
        }

        $campaign->delete();

        return response()->json(['message' => 'Campaign deleted successfully.']);
    }

    private function validatedData(Request $request): array
    {
        return $request->validate([
            'merchant_id' => ['required', 'integer', Rule::exists('merchants', 'id')],
            'name' => ['required', 'string', 'max:255'],
            'status' => ['required', Rule::in(['draft', 'active', 'paused', 'completed'])],
            'starts_at' => ['nullable', 'date'],
            'ends_at' => ['nullable', 'date', 'after_or_equal:starts_at'],
            'price' => ['required', 'numeric', 'min:0'],
            'currency' => ['required', 'string', 'size:3'],
        ]);
    }
}
