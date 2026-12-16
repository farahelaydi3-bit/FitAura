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
        'original_image_path',
        'season',
        'status',
        'is_favorite',
        'wear_count',
        'notes',
        'visual_embedding',
        'visual_model_version',
    ];

    protected $casts = [
        'is_favorite' => 'boolean',
        'wear_count' => 'integer',
        'visual_embedding' => 'array',
    ];

    public function category()
    {
        return $this->belongsTo(Category::class);
    }
}

