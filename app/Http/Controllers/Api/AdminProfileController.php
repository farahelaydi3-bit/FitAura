<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Admin;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;

class AdminProfileController extends Controller
{
    public function show(Request $request)
    {
        $admin = $request->user();
        if (! ($admin instanceof Admin)) {
            return response()->json(['message' => 'Admin access only.'], 403);
        }

        return response()->json(['admin' => $admin->only([
            'id', 'name', 'email', 'email_verified_at', 'created_at',
            'appearance_theme',
        ])]);
    }

    public function update(Request $request)
    {
        $admin = $request->user();
        if (! ($admin instanceof Admin)) {
            return response()->json(['message' => 'Admin access only.'], 403);
        }

        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', Rule::unique('admin', 'email')->ignore($admin->id)],
            'current_password' => ['required_with:password', 'current_password:admin'],
            'password' => ['nullable', 'string', 'min:8', 'confirmed'],
            'appearance_theme' => ['required', Rule::in(['light', 'dark', 'system'])],
        ]);

        $admin->name = $data['name'];
        $admin->email = $data['email'];
        $admin->fill([
            'appearance_theme' => $data['appearance_theme'],
        ]);
        if (! empty($data['password'])) {
            $admin->password = Hash::make($data['password']);
        }
        $admin->save();

        return response()->json([
            'message' => 'Profile updated successfully.',
            'admin' => $admin->only([
                'id', 'name', 'email', 'email_verified_at', 'created_at',
                'appearance_theme',
            ]),
        ]);
    }
}
