<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Models\Vacancy;
use App\Support\Rules;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/** Anyone can read open vacancies; shops manage their own and the administrator manages all. */
class VacancyController extends Controller
{
    public function index(Request $request)
    {
        $filters = $request->validate([
            'type' => ['nullable', Rule::in(Vacancy::TYPES)],
            'cooperative_id' => ['nullable', 'integer'],
        ]);

        return Vacancy::open()->with('cooperative:id,name')
            ->when($filters['type'] ?? null, fn (Builder $q, string $type) => $q->where('type', $type))
            ->when($filters['cooperative_id'] ?? null, fn (Builder $q, $id) => $q->where('cooperative_id', $id))
            ->orderBy('deadline')->latest('id')
            ->paginate(10);
    }

    public function mine(Request $request)
    {
        $user = $this->poster($request);

        return Vacancy::with('cooperative:id,name')
            ->when($user->role === 'cooperative', fn (Builder $q) => $q->where('cooperative_id', $user->cooperative_id))
            ->latest('id')->get();
    }

    public function store(Request $request)
    {
        $user = $this->poster($request);
        $vacancy = Vacancy::create($this->validated($request) + [
            'posted_by' => $user->id,
            'cooperative_id' => $user->role === 'cooperative' ? $user->cooperative_id : null,
        ]);

        return response()->json($vacancy, 201);
    }

    public function update(Request $request, Vacancy $vacancy)
    {
        $this->authorizeFor($request, $vacancy);
        $vacancy->update($this->validated($request));

        return $vacancy;
    }

    public function destroy(Request $request, Vacancy $vacancy)
    {
        $this->authorizeFor($request, $vacancy);
        $vacancy->delete();

        return response()->noContent();
    }

    private function poster(Request $request): User
    {
        $user = $request->user();
        abort_if($user->role === 'cooperative' && ! $user->isApprovedStaff(), 403, 'Your shop is awaiting approval.');

        return $user;
    }

    private function authorizeFor(Request $request, Vacancy $vacancy): void
    {
        $user = $this->poster($request);
        abort_unless($user->role === 'admin' || $vacancy->cooperative_id === $user->cooperative_id, 403);
    }

    private function validated(Request $request): array
    {
        return $request->validate([
            'type' => ['required', Rule::in(Vacancy::TYPES)],
            'title' => ['required', 'string', 'max:120'],
            'description' => ['required', 'string', 'max:2000'],
            'location' => ['nullable', 'string', 'max:150'],
            'openings' => ['nullable', 'integer', 'between:1,1000'],
            'deadline' => ['required', 'date', 'after_or_equal:today'],
            'contact_phone' => ['required', 'string', Rules::PHONE],
        ], ['contact_phone.regex' => Rules::messages()['phone.regex']]);
    }
}
