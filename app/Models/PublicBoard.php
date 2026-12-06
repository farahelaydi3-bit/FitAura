<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PublicBoard extends Model
{
    protected $table = 'public_boards';

    protected $fillable = [
        'admin_id',
        'title',
        'slug',
        'description',
        'cover_image',
        'occasion',
        'status',
        'published_at',
    ];

    public function items()
    {
        return $this->hasMany(PublicBoardItem::class);
    }

    protected $casts = [
        'published_at' => 'datetime',
    ];
}
