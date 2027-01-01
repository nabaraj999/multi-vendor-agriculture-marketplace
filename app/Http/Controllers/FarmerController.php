<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Support\Rules;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

/** Cooperative staff manage their own farmer members. */
class FarmerController extends Controller
{
    public function index(Request $request)
    {
        return $this->staff($request)->cooperative->members()
            ->where('role', 'farmer')
            ->orderBy('name')
            ->get();
    }

    /** Add a farmer who cannot register themselves. They get no login. */
    public function store(Request $request)
    {
        $staff = $this->staff($request);
        $data = $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'phone' => ['required', 'string', Rules::PHONE],
        ], Rules::messages());

        return response()->json(User::create($data + [
            'role' => 'farmer',
            'password' => Str::random(40),
            'cooperative_id' => $staff->cooperative_id,
            'verified_at' => now(),
        ]), 201);
    }

    public function verify(Request $request, User $farmer)
    {
        $staff = $this->staff($request);
        abort_unless($farmer->role === 'farmer' && $farmer->cooperative_id === $staff->cooperative_id, 403);
        $farmer->update(['verified_at' => now()]);

        return $farmer;
    }

    private function staff(Request $request): User
    {
        abort_unless($request->user()->isApprovedStaff(), 403, 'Your shop is awaiting approval.');

        return $request->user();
    }
}
