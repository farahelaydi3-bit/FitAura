<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PublicBoardItem extends Model
{
    protected $table = 'public_board_items';

    protected $fillable = [
        'public_board_id',
        'merchant_id',
        'ad_campaign_id',
        'name',
        'image_path',
        'position',
        'is_sponsored',
    ];

    protected $casts = [
        'is_sponsored' => 'boolean',
    ];
}
