<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\ClothingItem;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class ClosetTest extends TestCase
{
    use RefreshDatabase;

    private function image(string $name = 'shirt.png'): UploadedFile
    {
        return UploadedFile::fake()->createWithContent($name, base64_decode(
            'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII='
        ));
    }

    private function item(User $user): ClothingItem
    {
        $category = Category::firstOrCreate(['slug' => 'tops'], ['name' => 'Tops']);

        return $user->clothingItem()->create(['name' => 'Shirt', 'category_id' => $category->id]);
    }

    public function test_guests_cannot_access_the_closet(): void
    {
        $this->getJson('/api/user/clothing-items')->assertUnauthorized();
        $this->postJson('/api/user/clothing-items')->assertUnauthorized();
    }

    public function test_users_only_see_and_change_their_own_items(): void
    {
        $owner = User::factory()->create();
        $other = User::factory()->create();
        $own = $this->item($owner);
        $foreign = $this->item($other);
        $this->actingAs($owner, 'web');
        $this->getJson('/api/user/clothing-items')->assertOk()->assertJsonCount(1, 'items')->assertJsonPath('items.0.id', (string) $own->id);
        $url = '/api/user/clothing-items/'.$foreign->id;
        $this->getJson($url)->assertNotFound();
        $this->putJson($url, ['name' => 'Changed', 'category' => 'Tops'])->assertNotFound();
        $this->putJson($url.'/favorite', ['is_favorite' => true])->assertNotFound();
        $this->postJson($url.'/worn')->assertNotFound();
        $this->deleteJson($url)->assertNotFound();
        $this->assertDatabaseHas('clothing_items', ['id' => $foreign->id, 'name' => 'Shirt', 'wear_count' => 0, 'is_favorite' => false]);
    }

    public function test_original_upload_can_be_edited_favorited_worn_and_deleted(): void
    {
        Storage::fake('public');
        $user = User::factory()->create();
        $this->actingAs($user, 'web');
        $created = $this->postJson('/api/user/clothing-items', [
            'name' => 'Linen shirt', 'category' => 'Tops', 'color' => 'White', 'image' => $this->image(),
        ])->assertCreated()->assertJsonPath('image_processed', false);
        $item = ClothingItem::findOrFail($created->json('item.id'));
        $original = $item->image_path;
        Storage::disk('public')->assertExists($original);
        $url = '/api/user/clothing-items/'.$item->id;
        $this->putJson($url, ['name' => 'Summer shirt', 'category' => 'Sweaters', 'color' => 'Cream'])
            ->assertOk()->assertJsonPath('item.name', 'Summer shirt')->assertJsonPath('item.category', 'Sweaters');
        $this->assertSame($original, $item->fresh()->image_path);
        $this->putJson($url.'/favorite', ['is_favorite' => true])->assertOk()->assertJsonPath('is_favorite', true);
        $this->postJson($url.'/worn')->assertOk()->assertJsonPath('worn', 1);
        $this->getJson($url)->assertOk()->assertJsonPath('item.worn', 1);
        $this->deleteJson($url)->assertOk();
        Storage::disk('public')->assertMissing($original);
        $this->assertDatabaseMissing('clothing_items', ['id' => $item->id]);
    }

    public function test_replacing_a_photo_removes_old_files_and_preserves_item_state(): void
    {
        Storage::fake('public');
        $this->actingAs(User::factory()->create(), 'web');
        $created = $this->postJson('/api/user/clothing-items', [
            'name' => 'Shirt', 'category' => 'Tops', 'image' => $this->image(), 'processed_image' => $this->image('clean.png'),
        ])->assertCreated()->assertJsonPath('image_processed', true);
        $item = ClothingItem::findOrFail($created->json('item.id'));
        $old = [$item->image_path, $item->original_image_path];
        $item->update(['is_favorite' => true, 'wear_count' => 3, 'visual_embedding' => [0.1], 'visual_model_version' => 'old']);
        $this->postJson('/api/user/clothing-items/'.$item->id, [
            '_method' => 'PUT', 'name' => 'Updated shirt', 'category' => 'Tops', 'image' => $this->image('new.png'),
        ])->assertOk()->assertJsonPath('item.is_favorite', true)->assertJsonPath('item.worn', 3);
        Storage::disk('public')->assertMissing($old);
        Storage::disk('public')->assertExists($item->fresh()->image_path);
        $this->assertNull($item->fresh()->visual_embedding);
    }

    public function test_invalid_uploads_and_fields_do_not_create_items(): void
    {
        Storage::fake('public');
        $this->actingAs(User::factory()->create(), 'web');
        $this->postJson('/api/user/clothing-items', [
            'name' => str_repeat('x', 151), 'category' => 'Invalid', 'image' => UploadedFile::fake()->create('file.txt', 10, 'text/plain'),
        ])->assertUnprocessable()->assertJsonValidationErrors(['name', 'category', 'image']);
        $this->postJson('/api/user/clothing-items', [
            'name' => 'Shirt', 'category' => 'Tops', 'image' => $this->image()->size(5121),
        ])->assertUnprocessable()->assertJsonValidationErrors('image');
        $this->assertDatabaseCount('clothing_items', 0);
        $this->assertSame([], Storage::disk('public')->allFiles());
    }

    public function test_invalid_edits_leave_the_existing_item_intact(): void
    {
        $user = User::factory()->create();
        $item = $this->item($user);
        $this->actingAs($user, 'web')->putJson('/api/user/clothing-items/'.$item->id, [
            'name' => '', 'category' => 'Invalid',
        ])->assertUnprocessable()->assertJsonValidationErrors(['name', 'category']);
        $this->assertSame('Shirt', $item->fresh()->name);
    }

    public function test_clear_category_names_preserve_existing_categories(): void
    {
        $user = User::factory()->create();
        $this->actingAs($user, 'web');
        foreach (['Bottoms' => 'Pants', 'Knitwear' => 'Sweaters', 'Outerwear' => 'Jackets'] as $stored => $label) {
            $category = Category::create(['name' => $stored, 'slug' => strtolower($stored)]);
            $item = $user->clothingItem()->create(['name' => 'My item', 'category_id' => $category->id]);
            $url = '/api/user/clothing-items/'.$item->id;
            $this->getJson($url)->assertOk()->assertJsonPath('item.category', $label);
            $this->putJson($url, ['name' => 'Updated item', 'category' => $label])
                ->assertOk()->assertJsonPath('item.category', $label);
            $this->assertSame($category->id, $item->fresh()->category_id);
            // Older clients can still send the previous category name.
            $this->putJson($url, ['name' => 'Updated item', 'category' => $stored])
                ->assertOk()->assertJsonPath('item.category', $label);
        }
        $this->assertDatabaseCount('categories', 3);
    }

    public function test_abayas_can_be_added_and_selected_when_editing(): void
    {
        Storage::fake('public');
        $this->actingAs(User::factory()->create(), 'web');
        $created = $this->postJson('/api/user/clothing-items', [
            'name' => 'Black abaya', 'category' => 'Abayas', 'color' => 'Black', 'image' => $this->image(),
        ])->assertCreated()->assertJsonPath('item.category', 'Abayas');
        $id = $created->json('item.id');
        $this->putJson('/api/user/clothing-items/'.$id, ['name' => 'Everyday abaya', 'category' => 'Abayas'])
            ->assertOk()->assertJsonPath('item.category', 'Abayas');
        $this->getJson('/api/user/clothing-items')->assertOk()->assertJsonPath('items.0.category', 'Abayas');
        $this->assertDatabaseHas('categories', ['slug' => 'abayas', 'name' => 'Abayas']);
    }
}
