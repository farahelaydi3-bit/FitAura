<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class OutfitItem extends Model
{
    protected $table = 'outfit_items';

    protected $fillable = [
        'outfit_id',
        'clothing_item_id',
        'position',
    ];
}
