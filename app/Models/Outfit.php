<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Outfit extends Model
{
    protected $table = 'outfits';

    protected $fillable = [
        'user_id',
        'name',
        'occasion',
        'source',
        'notes',
    ];
}
