<?php

namespace App\Models;

// use Illuminate\Contracts\Auth\MustVerifyEmail;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;

class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasFactory, Notifiable;

    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $fillable = [
        'name',
        'email',
        'email_verified_at',
        'terms_accepted_at',
        'onboarding_completed_at',
        'password',
        'avatar_path',
        'city',
        'country',
        'latitude',
        'longitude',
        'preferred_styles',
        'preferred_occasions',
        'temperature_unit',
        'appearance_theme',
        'notification_preferences',
    ];

    /**
     * The attributes that should be hidden for serialization.
     *
     * @var list<string>
     */
    protected $hidden = [
        'password',
        'remember_token',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'terms_accepted_at' => 'datetime',
            'onboarding_completed_at' => 'datetime',
            'password' => 'hashed',
            'preferred_styles' => 'array',
            'preferred_occasions' => 'array',
            'notification_preferences' => 'array',
            'latitude' => 'float',
            'longitude' => 'float',
        ];
    }

    public function clothingItem()
    {
        return $this->hasMany(ClothingItem::class);
    }

    public function stylistConversations()
    {
        return $this->hasMany(StylistConversation::class);
    }

    public function outfit()
    {
        return $this->hasMany(Outfit::class);
    }

    public function plannedOutfit()
    {
        return $this->hasMany(PlannedOutfit::class);
    }

    public function subscription()
    {
        return $this->hasMany(Subscription::class);
    }

    public function featureUsage()
    {
        return $this->hasMany(FeatureUsage::class);
    }
}


