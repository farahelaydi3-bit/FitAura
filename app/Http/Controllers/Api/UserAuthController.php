<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;

class UserAuthController extends Controller
{
    public function register(Request $request)
    {
        $request->merge(['email' => mb_strtolower(trim((string) $request->input('email')))]);
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'email' => ['required', 'string', 'email', 'max:150', 'unique:users,email'],
            'password' => ['required', 'confirmed', Password::min(8)],
            'terms' => ['accepted'],
        ]);

        $user = User::create([
            'name' => $validated['name'],
            'email' => mb_strtolower($validated['email']),
            'password' => $validated['password'],
            'terms_accepted_at' => now(),
        ]);

        Auth::guard('web')->login($user);
        $request->session()->regenerate();

        return response()->json([
            'message' => 'Account created successfully.',
            'user' => $user,
        ], 201);
    }

    public function login(Request $request)
    {
        $request->merge(['email' => mb_strtolower(trim((string) $request->input('email')))]);
        $credentials = $request->validate([
            'email' => ['required', 'string', 'email', 'max:150'],
            'password' => ['required', 'string'],
        ]);

        if (! Auth::guard('web')->attempt($credentials, $request->boolean('remember'))) {
            return response()->json([
                'message' => 'The email or password is incorrect.',
            ], 422);
        }

        $request->session()->regenerate();

        return response()->json([
            'message' => 'Login successful.',
            'user' => $request->user('web'),
        ]);
    }

    public function me(Request $request)
    {
        $user = $request->user('web');
        abort_unless($user instanceof User, 403, 'User access only.');

        return response()->json(['user' => $user]);
    }

    public function saveOnboarding(Request $request)
    {
        $user = $request->user('web');
        abort_unless($user instanceof User, 403, 'User access only.');

        $skip = $request->boolean('skip');
        $validated = $request->validate([
            'skip' => ['sometimes', 'boolean'],
            'preferred_styles' => [$skip ? 'nullable' : 'required', 'array', 'min:1', 'max:6'],
            'preferred_styles.*' => [Rule::in(['minimal', 'classic', 'relaxed', 'expressive', 'romantic', 'streetwear'])],
            'preferred_occasions' => [$skip ? 'nullable' : 'required', 'array', 'min:1', 'max:6'],
            'preferred_occasions.*' => [Rule::in(['work', 'casual', 'evenings', 'events', 'travel', 'creative'])],
            'city' => [$skip ? 'nullable' : 'required', 'string', 'max:150'],
            'country' => [$skip ? 'nullable' : 'required', 'string', 'max:100'],
            'latitude' => [$skip ? 'nullable' : 'required', 'numeric', 'between:-90,90'],
            'longitude' => [$skip ? 'nullable' : 'required', 'numeric', 'between:-180,180'],
        ]);

        $profile = [];
        if (! $skip) {
            $profile = [
                'preferred_styles' => array_values(array_unique($validated['preferred_styles'])),
                'preferred_occasions' => array_values(array_unique($validated['preferred_occasions'])),
                'city' => trim($validated['city']),
                'country' => trim($validated['country']),
                'latitude' => $validated['latitude'],
                'longitude' => $validated['longitude'],
            ];
        }

        $user->forceFill($profile + ['onboarding_completed_at' => now()])->save();

        return response()->json([
            'message' => 'Onboarding saved successfully.',
            'user' => $user->fresh(),
        ]);
    }

    public function logout(Request $request)
    {
        abort_unless($request->user('web') instanceof User, 403, 'User access only.');

        Auth::guard('web')->logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return response()->json(['message' => 'Logout successful.']);
    }
}
