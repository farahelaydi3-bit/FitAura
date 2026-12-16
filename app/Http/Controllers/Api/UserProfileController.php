<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;

class UserProfileController extends Controller
{
    private function user(Request $request): User
    {
        $user = $request->user('web');
        abort_unless($user instanceof User, 403, 'User access only.');

        return $user;
    }

    private function profile(User $user): array
    {
        $data = $user->toArray();
        $data['avatar_url'] = $user->avatar_path ? asset('storage/'.$user->avatar_path) : null;
        $activeSubscription = $user->subscription()->with('plan')->where('status', 'active')->latest('started_at')->first();
        $data['plan_name'] = $activeSubscription?->plan?->name ?? 'Free plan';

        return [
            'user' => $data,
        ];
    }

    public function show(Request $request)
    {
        return response()->json($this->profile($this->user($request)));
    }

    public function update(Request $request)
    {
        $user = $this->user($request);
        $request->merge(['email' => mb_strtolower(trim((string) $request->input('email')))]);
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'email' => ['required', 'email', 'max:150', Rule::unique('users', 'email')->ignore($user->id)],
        ]);

        if ($validated['email'] !== $user->email) {
            $validated['email_verified_at'] = null;
        }

        $user->update($validated);

        return response()->json(['message' => 'Profile saved.', ...$this->profile($user->fresh())]);
    }

    public function uploadAvatar(Request $request)
    {
        $user = $this->user($request);
        $validated = $request->validate([
            'photo' => ['required', 'image', 'mimes:jpg,jpeg,png', 'max:5120'],
        ]);

        $oldPath = $user->avatar_path;
        $path = $validated['photo']->store('avatars', 'public');
        $user->update(['avatar_path' => $path]);

        if ($oldPath) {
            Storage::disk('public')->delete($oldPath);
        }

        return response()->json(['message' => 'Profile photo saved.', ...$this->profile($user->fresh())]);
    }

    public function updatePreferences(Request $request)
    {
        $user = $this->user($request);
        $validated = $request->validate([
            'preferred_styles' => ['required', 'array', 'max:6'],
            'preferred_styles.*' => [Rule::in(['minimal', 'classic', 'relaxed', 'expressive', 'romantic', 'streetwear'])],
            'preferred_occasions' => ['required', 'array', 'max:6'],
            'preferred_occasions.*' => [Rule::in(['work', 'casual', 'evenings', 'events', 'travel', 'creative'])],
        ]);

        $user->update([
            'preferred_styles' => array_values(array_unique($validated['preferred_styles'])),
            'preferred_occasions' => array_values(array_unique($validated['preferred_occasions'])),
        ]);

        return response()->json(['message' => 'Style preferences saved.', ...$this->profile($user->fresh())]);
    }

    public function updateLocation(Request $request)
    {
        $user = $this->user($request);
        $validated = $request->validate([
            'city' => ['required', 'string', 'max:150'],
            'country' => ['required', 'string', 'max:100'],
            'latitude' => ['required', 'numeric', 'between:-90,90'],
            'longitude' => ['required', 'numeric', 'between:-180,180'],
            'temperature_unit' => ['required', Rule::in(['C', 'F'])],
        ]);

        $user->update([
            'city' => $validated['city'],
            'country' => $validated['country'],
            'latitude' => $validated['latitude'],
            'longitude' => $validated['longitude'],
            'temperature_unit' => $validated['temperature_unit'],
        ]);

        return response()->json(['message' => 'Location saved.', ...$this->profile($user->fresh())]);
    }

    public function updateAppearance(Request $request)
    {
        $validated = $request->validate(['appearance_theme' => ['required', Rule::in(['light', 'dark', 'system'])]]);
        $user = $this->user($request);
        $user->update($validated);

        return response()->json(['message' => 'Appearance saved.', ...$this->profile($user->fresh())]);
    }

    public function updateNotifications(Request $request)
    {
        $validated = $request->validate([
            'notification_preferences' => ['required', 'array'],
            'notification_preferences.daily' => ['required', 'boolean'],
            'notification_preferences.weather' => ['required', 'boolean'],
            'notification_preferences.planning' => ['required', 'boolean'],
            'notification_preferences.news' => ['required', 'boolean'],
        ]);
        $user = $this->user($request);
        $user->update(['notification_preferences' => $validated['notification_preferences']]);

        return response()->json(['message' => 'Notification preferences saved.', ...$this->profile($user->fresh())]);
    }

    public function export(Request $request)
    {
        $user = $this->user($request);
        $user->load(['clothingItem', 'outfit', 'plannedOutfit', 'subscription', 'featureUsage']);

        return response()->json([
            'exported_at' => now()->toIso8601String(),
            'profile' => $user->makeHidden(['password', 'remember_token'])->toArray(),
        ])->header('Content-Disposition', 'attachment; filename="fitaura-account-data.json"');
    }

    public function destroy(Request $request)
    {
        $user = $this->user($request);
        $validated = $request->validate(['current_password' => ['required', 'string']]);
        abort_unless(Hash::check($validated['current_password'], $user->password), 422, 'The password is incorrect.');

        if ($user->avatar_path) {
            Storage::disk('public')->delete($user->avatar_path);
        }

        DB::table(config('session.table', 'sessions'))->where('user_id', $user->id)->delete();
        $user->delete();
        auth('web')->logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return response()->json(['message' => 'Account deleted.']);
    }
}
