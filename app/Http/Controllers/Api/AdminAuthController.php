<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Admin;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class AdminAuthController extends Controller
{
    public function login(Request $request)
    {
        $credentials = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        if (! Auth::guard('admin')->attempt($credentials)) {
            return response()->json([
                'message' => 'The email or password is incorrect.',
            ], 401);
        }

        $request->session()->regenerate();

        return response()->json([
            'message' => 'Login successful.',
            'admin' => Auth::guard('admin')->user(),
        ]);
    }

    public function me(Request $request)
    {
        $admin = $request->user();

        if (! ($admin instanceof Admin)) {
            return response()->json(['message' => 'Admin access only.'], 403);
        }

        return response()->json(['admin' => $admin]);
    }

    public function logout(Request $request)
    {
        $admin = $request->user();

        if (! ($admin instanceof Admin)) {
            return response()->json(['message' => 'Admin access only.'], 403);
        }

        Auth::guard('admin')->logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return response()->json(['message' => 'Logout successful.']);
    }
}
