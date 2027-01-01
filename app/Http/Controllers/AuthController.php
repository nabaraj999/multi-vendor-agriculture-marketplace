<?php

namespace App\Http\Controllers;

use App\Models\Cooperative;
use App\Models\CooperativeDocument;
use App\Models\User;
use App\Support\Godawari;
use App\Support\Rules;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function me(Request $request)
    {
        return ['user' => $request->user()?->load('cooperative')];
    }

    public function register(Request $request)
    {
        $documents = [];
        foreach (CooperativeDocument::TYPES as $type => $required) {
            $documents["documents.$type"] = [
                'exclude_unless:role,cooperative', $required ? 'required' : 'nullable',
                'file', 'mimes:pdf,jpg,jpeg,png,webp', 'max:2048',
            ];
        }
        // The office photo must be a picture, not a scanned paper.
        $documents['documents.office_photo'][3] = 'mimes:jpg,jpeg,png,webp';

        $data = $request->validate($documents + [
            'pan_number' => ['exclude_unless:role,cooperative', 'required', 'digits:9', 'unique:cooperatives'],
            'name' => ['required', 'string', 'max:100'],
            'email' => ['required', 'email:rfc,filter', 'max:150', 'unique:users'],
            'phone' => ['required', 'string', Rules::PHONE],
            'password' => ['required', 'confirmed', Rules::password()],
            // Administrators are never created through registration.
            'role' => ['required', Rule::in(['farmer', 'cooperative', 'buyer'])],
            'cooperative_id' => [
                'exclude_unless:role,farmer', 'required',
                Rule::exists('cooperatives', 'id')->whereNotNull('approved_at'),
            ],
            'cooperative_name' => ['exclude_unless:role,cooperative', 'required', 'string', 'max:150', 'unique:cooperatives,name'],
            'registration_number' => ['exclude_unless:role,cooperative', 'required', 'string', 'max:50', Rules::REGISTRATION_NUMBER, 'unique:cooperatives'],
            'ward' => ['exclude_unless:role,cooperative', 'required', 'integer', 'between:1,'.Cooperative::WARDS],
            'address' => ['exclude_unless:role,cooperative', 'required', 'string', 'max:150'],
            'latitude' => ['exclude_unless:role,cooperative', 'required', 'numeric', 'between:-90,90'],
            'longitude' => ['exclude_unless:role,cooperative', 'required', 'numeric', 'between:-180,180'],
            // Only Google Maps links, because the administrator opens them.
            'map_url' => ['exclude_unless:role,cooperative', 'nullable', 'string', 'max:500',
                'regex:~^https://(maps\.app\.goo\.gl|goo\.gl/maps|(www\.)?google\.com/maps|share\.google)/\S+$~'],
        ], [
            ...Rules::messages(),
            'latitude.required' => 'Mark your shop on the map.',
            'longitude.required' => 'Mark your shop on the map.',
            'map_url.regex' => 'Paste a link copied from Google Maps.',
        ], collect(CooperativeDocument::TYPES)->keys()
            ->mapWithKeys(fn (string $type) => ["documents.$type" => str_replace('_', ' ', $type)])
            ->merge(['cooperative_name' => 'shop name', 'cooperative_id' => 'shop'])->all());

        if ($data['role'] === 'cooperative' && ! Godawari::contains((float) $data['latitude'], (float) $data['longitude'])) {
            throw ValidationException::withMessages(['latitude' => 'This service is not available in your area yet. It covers Godawari Municipality only.']);
        }

        $user = DB::transaction(function () use ($data, $request) {
            // Staff register a new cooperative, which stays pending until approved.
            if ($data['role'] === 'cooperative') {
                $cooperative = Cooperative::create([
                    'name' => $data['cooperative_name'],
                    // Godawari Municipality is in Lalitpur.
                    'district' => 'Lalitpur',
                    'registration_number' => $data['registration_number'],
                    'ward' => $data['ward'],
                    'address' => $data['address'],
                    'latitude' => $data['latitude'],
                    'longitude' => $data['longitude'],
                    'map_url' => $data['map_url'] ?? null,
                    'phone' => $data['phone'],
                    'pan_number' => $data['pan_number'],
                ]);
                $data['cooperative_id'] = $cooperative->id;

                // The default disk is private: these files have no public URL.
                foreach ($request->file('documents', []) as $type => $file) {
                    $cooperative->documents()->create([
                        'type' => $type,
                        'path' => $file->store("cooperative-documents/{$cooperative->id}", 'local'),
                        'hash' => hash_file('sha256', $file->getRealPath()),
                    ]);
                }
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
