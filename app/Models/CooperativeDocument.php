<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/** A paper or photo sent with an application. Stored privately; only administrators read it. */
class CooperativeDocument extends Model
{
    /** type => whether an application is refused without it. */
    public const TYPES = [
        'registration_certificate' => true,
        'pan_certificate' => true,
        'contact_citizenship' => true,
        'office_photo' => true,
    ];

    protected $fillable = ['type', 'path', 'hash'];

    protected $hidden = ['path', 'hash'];
}
