<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Merchant extends Model
{
    protected $table = 'merchants';

    protected $fillable = [
        'name',
        'website_url',
        'logo_path',
        'contact_email',
        'city',
        'country',
        'latitude',
        'longitude',
        'status',
    ];

    protected $casts = [
        'latitude' => 'float',
        'longitude' => 'float',
    ];

    public function adCampaigns()
    {
        return $this->hasMany(AdCampaign::class);
    }

    public function publicBoardItems()
    {
        return $this->hasMany(PublicBoardItem::class);
    }
}
