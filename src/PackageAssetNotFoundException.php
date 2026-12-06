<?php

declare(strict_types=1);

namespace Axn\ToolKit;

use RuntimeException;

/**
 * A published package file, or the manifest that versions it, cannot be found.
 */
class PackageAssetNotFoundException extends RuntimeException
{
    public static function missingManifest(string $directory): self
    {
        return new self(\sprintf(
            'Unable to locate the manifest of the package files: public/vendor/%s/manifest.json. Publish them with: php artisan vendor:publish --tag=%s-dist --force',
            $directory,
            self::package($directory),
        ));
    }

    public static function missingEntry(string $directory, string $file): self
    {
        return new self(\sprintf(
            'Unable to locate the package file %s in public/vendor/%s/manifest.json. Publish the files again with: php artisan vendor:publish --tag=%s-dist --force',
            $file,
            $directory,
            self::package($directory),
        ));
    }

    /**
     * The package name is the first segment of the directory (users-access/admin).
     */
    private static function package(string $directory): string
    {
        return explode('/', $directory)[0];
    }
}
