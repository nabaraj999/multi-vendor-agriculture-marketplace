<?php

namespace App\Http\Controllers;

use App\Support\Rules;
use Illuminate\Http\Request;

class ProfileController extends Controller
{
    public function update(Request $request)
    {
        $request->user()->update($request->validate([
            'name' => ['required', 'string', 'max:100'],
            'phone' => ['required', 'string', Rules::PHONE],
        ], Rules::messages()));

        return ['user' => $request->user()->load('cooperative')];
    }
}
