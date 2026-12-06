<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AdCampaign;
use App\Models\Admin;
use App\Models\Category;
use App\Models\Merchant;
use App\Models\Plan;
use App\Models\PublicBoard;
use App\Models\Subscription;
use App\Models\User;
use Illuminate\Http\Request;

class AdminDashboardController extends Controller
{
    public function stats(Request $request)
    {
        if (! ($request->user() instanceof Admin)) {
            return response()->json(['message' => 'Admin access only.'], 403);
        }

        return response()->json([
            'users_count' => User::count(),
            'subscriptions_count' => Subscription::where('status', 'active')
                ->distinct()
                ->count('user_id'),
            'categories_count' => Category::count(),
            'published_boards_count' => PublicBoard::where('status', 'published')->count(),
            'active_campaigns_count' => AdCampaign::where('status', 'active')->count(),
            'campaign_status_counts' => AdCampaign::query()
                ->selectRaw('status, COUNT(*) as total')
                ->groupBy('status')
                ->pluck('total', 'status'),
            'active_merchants_count' => Merchant::where('status', 'active')->count(),
            'active_plans_count' => Plan::where('is_active', true)->count(),
            'recent_users' => User::query()
                ->latest()
                ->take(5)
                ->get(['id', 'name', 'email', 'created_at']),
            'recent_subscriptions' => Subscription::query()
                ->with(['user:id,name', 'plan:id,name'])
                ->latest()
                ->take(5)
                ->get(['id', 'user_id', 'plan_id', 'status', 'started_at', 'created_at']),
        ]);
    }

    public function mapData(Request $request)
    {
        if (! ($request->user() instanceof Admin)) {
            return response()->json(['message' => 'Admin access only.'], 403);
        }

        $arabCountries = [
            'Algeria', 'Bahrain', 'Comoros', 'Djibouti', 'Egypt', 'Iraq', 'Jordan',
            'Kuwait', 'Lebanon', 'Libya', 'Mauritania', 'Morocco', 'Oman',
            'Palestine', 'Qatar', 'Saudi Arabia', 'Somalia', 'Sudan', 'Syria',
            'Tunisia', 'United Arab Emirates', 'Yemen',
        ];

        $usersByCity = User::query()
            ->whereIn('country', $arabCountries)
            ->select(['city', 'country', 'latitude', 'longitude'])
            ->selectRaw('COUNT(*) as users_count')
            ->whereNotNull('city')
            ->whereNotNull('latitude')
            ->whereNotNull('longitude')
            ->groupBy('city', 'country', 'latitude', 'longitude')
            ->get();

        $merchants = Merchant::query()
            ->whereIn('country', $arabCountries)
            ->where('status', 'active')
            ->whereNotNull('latitude')
            ->whereNotNull('longitude')
            ->withCount(['adCampaigns as active_campaigns_count' => function ($query) {
                $query->where('status', 'active');
            }])
            ->get(['id', 'name', 'city', 'country', 'latitude', 'longitude']);

        return response()->json([
            'users_by_city' => $usersByCity,
            'merchants' => $merchants,
        ]);
    }
}
