<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ClothingItem extends Model
{
    protected $table = 'clothing_items';

    protected $fillable = [
        'user_id',
        'category_id',
        'name',
        'brand',
        'color',
        'image_path',
        'season',
        'status',
        'is_favorite',
        'notes',
    ];

    protected $casts = [
        'is_favorite' => 'boolean',
    ];
}
