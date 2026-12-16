<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class StylistMessage extends Model
{
    protected $fillable = [
        'stylist_conversation_id',
        'role',
        'content',
        'recommendations',
        'feedback',
    ];

    protected $casts = [
        'recommendations' => 'array',
        'feedback' => 'integer',
    ];

    public function conversation(): BelongsTo
    {
        return $this->belongsTo(StylistConversation::class, 'stylist_conversation_id');
    }
}
