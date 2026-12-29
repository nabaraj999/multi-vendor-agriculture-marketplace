<?php

namespace App\Http\Controllers;

use App\Models\Cooperative;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function me(Request $request)
    {
        return ['user' => $request->user()?->load('cooperative')];
    }

    public function register(Request $request)
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'email' => ['required', 'email', 'max:150', 'unique:users'],
            'phone' => ['required', 'string', 'max:20'],
            'password' => ['required', 'confirmed', Password::min(8)],
            // Administrators are never created through registration.
            'role' => ['required', Rule::in(['farmer', 'cooperative', 'buyer'])],
            'cooperative_id' => [
                'exclude_unless:role,farmer', 'required',
                Rule::exists('cooperatives', 'id')->whereNotNull('approved_at'),
            ],
            'cooperative_name' => ['exclude_unless:role,cooperative', 'required', 'string', 'max:150', 'unique:cooperatives,name'],
            'district' => ['exclude_unless:role,cooperative', 'required', 'string', 'max:60'],
        ]);

        $user = DB::transaction(function () use ($data) {
            // Staff register a new cooperative, which stays pending until approved.
            if ($data['role'] === 'cooperative') {
                $data['cooperative_id'] = Cooperative::create([
                    'name' => $data['cooperative_name'],
                    'district' => $data['district'],
                    'phone' => $data['phone'],
                ])->id;
            }

            return User::create($data);
        });

        Auth::login($user);
        $request->session()->regenerate();

        return response()->json(['user' => $user->load('cooperative')], 201);
    }

    public function login(Request $request)
    {
        $credentials = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        if (! Auth::attempt($credentials)) {
            throw ValidationException::withMessages(['email' => 'The email or password is incorrect.']);
        }

        if ($request->user()->suspended_at) {
            Auth::guard('web')->logout();
            throw ValidationException::withMessages(['email' => 'This account has been suspended.']);
        }

        $request->session()->regenerate();

        return ['user' => $request->user()->load('cooperative')];
    }

    public function logout(Request $request)
    {
        Auth::guard('web')->logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return response()->noContent();
    }
}
