<?php

namespace App\Http\Controllers;

use App\Models\StaffMember;
use App\Models\User;
use App\Support\Rules;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/** Each shop keeps its own staff records, and the administrator keeps the platform's. Neither sees the other's. */
class StaffController extends Controller
{
    public function index(Request $request)
    {
        return $this->own($request)->orderByDesc('is_active')->orderBy('name')->get();
    }

    public function store(Request $request)
    {
        $user = $this->employer($request);
        $member = StaffMember::create($this->validated($request) + ['cooperative_id' => $this->shopId($user)]);

        return response()->json($member, 201);
    }

    public function update(Request $request, int $id)
    {
        $member = $this->own($request)->findOrFail($id);
        $member->update($this->validated($request));

        return $member;
    }

    public function destroy(Request $request, int $id)
    {
        $this->own($request)->findOrFail($id)->delete();

        return response()->noContent();
    }

    private function own(Request $request): Builder
    {
        $shop = $this->shopId($this->employer($request));

        return StaffMember::query()->where('cooperative_id', $shop);
    }

    private function shopId(User $user): ?int
    {
        return $user->role === 'cooperative' ? $user->cooperative_id : null;
    }

    private function employer(Request $request): User
    {
        $user = $request->user();
        abort_if($user->role === 'cooperative' && ! $user->isApprovedStaff(), 403, 'Your shop is awaiting approval.');

        return $user;
    }

    private function validated(Request $request): array
    {
        return $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'position' => ['required', Rule::in(StaffMember::POSITIONS)],
            'phone' => ['required', 'string', Rules::PHONE],
            'email' => ['nullable', 'email:rfc,filter', 'max:150'],
            'address' => ['required', 'string', 'max:150'],
            // Districts write it differently, so allow digits in either script with - and /.
            'citizenship_number' => ['nullable', 'string', 'max:30', 'regex:~^[\p{N}/\- ]+$~u'],
            'joined_on' => ['nullable', 'date', 'before_or_equal:today'],
            'salary' => ['nullable', 'numeric', 'between:0,10000000'],
            'emergency_phone' => ['nullable', 'string', Rules::PHONE],
            'note' => ['nullable', 'string', 'max:300'],
            'is_active' => ['required', 'boolean'],
        ], Rules::messages() + [
            'emergency_phone.regex' => 'Enter a valid Nepali number for the emergency contact.',
            'citizenship_number.regex' => 'The citizenship number may use digits, spaces, - and / only.',
        ]);
    }
}
