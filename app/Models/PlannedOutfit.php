<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PlannedOutfit extends Model
{
    protected $table = 'planned_outfits';

    protected $fillable = [
        'user_id',
        'outfit_id',
        'planned_date',
        'occasion',
        'note',
    ];

    protected $casts = [
        'planned_date' => 'date',
    ];
}
