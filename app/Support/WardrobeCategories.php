<?php

namespace App\Support;

class WardrobeCategories
{
    // Keep existing database categories and slugs compatible with older clients.
    private const LABELS = [
        'Tops' => 'Tops',
        'Abayas' => 'Abayas',
        'Bottoms' => 'Pants',
        'Knitwear' => 'Sweaters',
        'Outerwear' => 'Jackets',
        'Shoes' => 'Shoes',
        'Accessories' => 'Accessories',
    ];

    public static function acceptedNames(): array
    {
        return array_values(array_unique(array_merge(array_keys(self::LABELS), array_values(self::LABELS))));
    }

    public static function label(string $name): string
    {
        return self::LABELS[$name] ?? $name;
    }

    public static function storageName(string $name): string
    {
        return array_search($name, self::LABELS, true) ?: $name;
    }
}
