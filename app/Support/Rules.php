<?php

namespace App\Support;

use Illuminate\Validation\Rules\Password;

/** Input rules shared by several forms. The same patterns are mirrored in resources/js/ui.jsx. */
class Rules
{
    /** A Nepali mobile number (10 digits) or a Kathmandu Valley landline (01 and 7 digits). */
    public const PHONE = 'regex:/^(9[678]\d{8}|01\d{7})$/';

    /** Formats differ between offices, so only require a digit and no unusual characters. */
    public const REGISTRATION_NUMBER = 'regex:~^(?=.*\p{N})[\p{L}\p{M}\p{N}/\-. ]+$~u';

    public static function password(): Password
    {
        return Password::min(8)->mixedCase()->numbers();
    }

    public static function messages(): array
    {
        return [
            'phone.regex' => 'Enter a 10 digit mobile number starting with 96, 97 or 98, or a landline starting with 01.',
            'registration_number.regex' => 'The registration number needs at least one digit and may use letters, spaces, / - and .',
        ];
    }
}
