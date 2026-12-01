<?php

namespace App\Support;

use GdImage;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use RuntimeException;
use Throwable;

/**
 * Re-encodes uploaded post images with GD into a compressed WebP and a thumbnail.
 *
 * Re-encoding drops EXIF data (including GPS) and anything appended to the original file,
 * so only pixels produced by GD are ever served. File names are random UUIDs.
 */
final class PostImage
{
    private const MAX_SIDE = 1600;

    private const THUMB_SIDE = 480;

    private const QUALITY = 80;

    public static function store(UploadedFile $file): string
    {
        $startedAt = hrtime(true);
        $source = @imagecreatefromstring((string) file_get_contents($file->getRealPath()));

        if (! $source instanceof GdImage) {
            throw ValidationException::withMessages(['image' => __('validation.image', ['attribute' => __('validation.attributes.image')])]);
        }

        // WebP cannot encode palette images (e.g. 8-bit PNG).
        if (! imageistruecolor($source)) {
            imagepalettetotruecolor($source);
        }

        $name = (string) Str::uuid();
        $directory = self::directory();

        if (! is_dir($directory) && ! mkdir($directory, 0755, true) && ! is_dir($directory)) {
            throw new RuntimeException('Cannot create the media directory.');
        }

        try {
            self::encode($source, self::MAX_SIDE, "{$directory}/{$name}.webp");
            self::encode($source, self::THUMB_SIDE, "{$directory}/{$name}-thumb.webp");
        } catch (Throwable $e) {
            self::delete($name);

            throw $e;
        }

        Log::info('Image re-encoded to WebP', [
            'event' => 'media.image.stored',
            'mediaId' => $name,
            'sourceType' => $file->getMimeType(),
            'sourceBytes' => $file->getSize(),
            'storedBytes' => (int) @filesize("{$directory}/{$name}.webp"),
            'thumbBytes' => (int) @filesize("{$directory}/{$name}-thumb.webp"),
            'width' => imagesx($source),
            'height' => imagesy($source),
            'durationMs' => round((hrtime(true) - $startedAt) / 1e6, 2),
        ]);

        return $name;
    }

    public static function delete(?string $name): void
    {
        if ($name === null || ! Str::isUuid($name)) {
            return;
        }

        foreach (["{$name}.webp", "{$name}-thumb.webp"] as $file) {
            $path = self::directory().'/'.$file;

            if (is_file($path)) {
                @unlink($path);
            }
        }
    }

    /**
     * @return array{url: string, thumb_url: string}|null
     */
    public static function urls(?string $name): ?array
    {
        if ($name === null) {
            return null;
        }

        $base = rtrim((string) config('warta.media_url'), '/');

        return ['url' => "{$base}/{$name}.webp", 'thumb_url' => "{$base}/{$name}-thumb.webp"];
    }

    private static function encode(GdImage $source, int $maxSide, string $path): void
    {
        $width = imagesx($source);
        $height = imagesy($source);
        $scale = min(1, $maxSide / max($width, $height));

        $image = $scale < 1
            ? imagescale($source, max(1, (int) round($width * $scale)), max(1, (int) round($height * $scale)), IMG_BICUBIC)
            : $source;

        if (! $image instanceof GdImage) {
            throw new RuntimeException('Failed to resize the image.');
        }

        imagesavealpha($image, true);

        if (! imagewebp($image, $path, self::QUALITY)) {
            throw new RuntimeException('Failed to encode the image.');
        }
    }

    private static function directory(): string
    {
        return rtrim((string) config('warta.media_path'), '/');
    }
}
