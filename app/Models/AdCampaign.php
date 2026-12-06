<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class AdCampaign extends Model
{
    protected $table = 'ad_campaigns';

    protected $fillable = [
        'merchant_id',
        'admin_id',
        'name',
        'status',
        'starts_at',
        'ends_at',
        'price',
        'currency',
        'impressions_count',
        'clicks_count',
    ];

    public function merchant()
    {
        return $this->belongsTo(Merchant::class);
    }

    protected $casts = [
        'starts_at' => 'datetime',
        'ends_at' => 'datetime',
        'price' => 'decimal:2',
    ];
}
