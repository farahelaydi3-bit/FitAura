<?php

namespace Database\Seeders;

use App\Models\Merchant;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class MapDemoDataSeeder extends Seeder
{
    public function run(): void
    {
        // Synthetic profiles for map testing only; all email addresses use the reserved .test domain.
        $people = [
            ['Aisha Al Nuaimi', 'Dubai', 'United Arab Emirates', 25.2048, 55.2708],
            ['Mariam Al Mazrouei', 'Dubai', 'United Arab Emirates', 25.2048, 55.2708],
            ['Fatima Al Mansoori', 'Abu Dhabi', 'United Arab Emirates', 24.4539, 54.3773],
            ['Nora Al Harbi', 'Riyadh', 'Saudi Arabia', 24.7136, 46.6753],
            ['Layan Al Qahtani', 'Riyadh', 'Saudi Arabia', 24.7136, 46.6753],
            ['Sara Al Otaibi', 'Jeddah', 'Saudi Arabia', 21.4858, 39.1925],
            ['Omar Hassan', 'Cairo', 'Egypt', 30.0444, 31.2357],
            ['Nour El Din', 'Cairo', 'Egypt', 30.0444, 31.2357],
            ['Salma Mahmoud', 'Alexandria', 'Egypt', 31.2001, 29.9187],
            ['Maya Khoury', 'Beirut', 'Lebanon', 33.8938, 35.5018],
            ['Karim Nassar', 'Beirut', 'Lebanon', 33.8938, 35.5018],
            ['Leila Haddad', 'Beirut', 'Lebanon', 33.8938, 35.5018],
            ['Elif Yilmaz', 'Istanbul', 'Turkey', 41.0082, 28.9784],
            ['Deniz Kaya', 'Istanbul', 'Turkey', 41.0082, 28.9784],
            ['Can Demir', 'Ankara', 'Turkey', 39.9334, 32.8597],
            ['Oliver Bennett', 'London', 'United Kingdom', 51.5072, -0.1276],
            ['Amelia Clarke', 'London', 'United Kingdom', 51.5072, -0.1276],
            ['Noah Wilson', 'Manchester', 'United Kingdom', 53.4808, -2.2426],
            ['Camille Laurent', 'Amman', 'Jordan', 31.9539, 35.9106],
            ['Hugo Martin', 'Amman', 'Jordan', 31.9539, 35.9106],
            ['Ines Bernard', 'Amman', 'Jordan', 31.9539, 35.9106],
            ['Lucia Garcia', 'Madrid', 'Spain', 40.4168, -3.7038],
            ['Mateo Fernandez', 'Madrid', 'Spain', 40.4168, -3.7038],
            ['Sofia Ruiz', 'Madrid', 'Spain', 40.4168, -3.7038],
            ['Lena Fischer', 'Berlin', 'Germany', 52.52, 13.405],
            ['Elias Weber', 'Berlin', 'Germany', 52.52, 13.405],
            ['Hanna Schneider', 'Berlin', 'Germany', 52.52, 13.405],
            ['Giulia Rossi', 'Milan', 'Italy', 45.4642, 9.19],
            ['Luca Conti', 'Milan', 'Italy', 45.4642, 9.19],
            ['Sofia Romano', 'Milan', 'Italy', 45.4642, 9.19],
            ['Ava Mitchell', 'New York', 'United States', 40.7128, -74.006],
            ['Ethan Brooks', 'New York', 'United States', 40.7128, -74.006],
            ['Maya Carter', 'Los Angeles', 'United States', 34.0522, -118.2437],
            ['Olivia Chen', 'Toronto', 'Canada', 43.6532, -79.3832],
            ['Liam Thompson', 'Toronto', 'Canada', 43.6532, -79.3832],
            ['Chloe Martin', 'Toronto', 'Canada', 43.6532, -79.3832],
            ['Haruto Tanaka', 'Tokyo', 'Japan', 35.6762, 139.6503],
            ['Yui Sato', 'Tokyo', 'Japan', 35.6762, 139.6503],
            ['Ren Nakamura', 'Tokyo', 'Japan', 35.6762, 139.6503],
            ['Seoyeon Kim', 'Seoul', 'South Korea', 37.5665, 126.978],
            ['Jiho Park', 'Seoul', 'South Korea', 37.5665, 126.978],
            ['Minjun Lee', 'Seoul', 'South Korea', 37.5665, 126.978],
            ['Anaya Sharma', 'Dubai', 'United Arab Emirates', 25.2048, 55.2708],
            ['Aarav Patel', 'Dubai', 'United Arab Emirates', 25.2048, 55.2708],
            ['Ishita Rao', 'Dubai', 'United Arab Emirates', 25.2048, 55.2708],
        ];

        foreach ($people as $index => [$name, $city, $country, $latitude, $longitude]) {
            $email = sprintf('map.demo.%02d@example.test', $index + 1);
            $user = User::firstOrNew(['email' => $email]);

            if (! $user->exists) {
                $user->password = Hash::make(Str::random(48));
            }

            $user->fill([
                'name' => $name,
                'city' => $city,
                'country' => $country,
                'latitude' => $latitude,
                'longitude' => $longitude,
                'temperature_unit' => 'C',
            ]);
            $user->save();
        }

        // These are representative city-center map locations, not verified shop branches or partnerships.
        $brands = [
            ['Zara', 'Amman', 'Jordan', 31.9539, 35.9106],
            ['Bershka', 'Dubai', 'United Arab Emirates', 25.2048, 55.2708],
            ['Pull&Bear', 'Riyadh', 'Saudi Arabia', 24.7136, 46.6753],
            ['Stradivarius', 'Cairo', 'Egypt', 30.0444, 31.2357],
            ['H&M', 'Istanbul', 'Turkey', 41.0082, 28.9784],
            ['Mango', 'London', 'United Kingdom', 51.5072, -0.1276],
            ['Uniqlo', 'Tokyo', 'Japan', 35.6762, 139.6503],
            ['Massimo Dutti', 'Madrid', 'Spain', 40.4168, -3.7038],
            ['Oysho', 'Dubai', 'United Arab Emirates', 25.2048, 55.2708],
            ['COS', 'Berlin', 'Germany', 52.52, 13.405],
            ['Gap', 'New York', 'United States', 40.7128, -74.006],
            ['Old Navy', 'Toronto', 'Canada', 43.6532, -79.3832],
            ['American Eagle', 'Seoul', 'South Korea', 37.5665, 126.978],
            ['Abercrombie & Fitch', 'Sydney', 'Australia', -33.8688, 151.2093],
            ['Urban Outfitters', 'Milan', 'Italy', 45.4642, 9.19],
            ['Forever 21', 'Manila', 'Philippines', 14.5995, 120.9842],
            ['Marks & Spencer', 'Beirut', 'Lebanon', 33.8938, 35.5018],
            ['Next', 'Casablanca', 'Morocco', 33.5731, -7.5898],
            ['Primark', 'Sao Paulo', 'Brazil', -23.5505, -46.6333],
        ];

        foreach ($brands as [$name, $city, $country, $latitude, $longitude]) {
            Merchant::updateOrCreate(
                ['name' => $name],
                [
                    'city' => $city,
                    'country' => $country,
                    'latitude' => $latitude,
                    'longitude' => $longitude,
                    'status' => 'active',
                ]
            );
        }
    }
}
