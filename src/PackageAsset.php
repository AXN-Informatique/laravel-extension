<?php

declare(strict_types=1);

namespace Axn\ToolKit;

/**
 * Resolves the URL of a compiled file that a package publishes in
 * `public/vendor/<directory>`, versioned by the fingerprint read from the
 * `manifest.json` published next to it.
 *
 * Each manifest is read once and kept for the lifetime of the container, as
 * `mix()` does: under Octane, a new publication requires restarting the workers.
 */
class PackageAsset
{
    /**
     * Manifests already read, keyed by directory.
     *
     * @var array<string, array<string, string>>
     */
    private array $manifests = [];

    /**
     * Get the versioned URL of a published package file.
     *
     * When the manifest or its entry is missing, throws in debug mode;
     * otherwise reports the error and returns the URL without fingerprint.
     *
     * @throws PackageAssetNotFoundException
     */
    public function __invoke(string $directory, string $file): string
    {
        $directory = trim($directory, '/');
        $url = asset('vendor/'.$directory.'/'.$file);

        try {
            $fingerprint = $this->fingerprint($directory, $file);
        } catch (PackageAssetNotFoundException $packageAssetNotFoundException) {
            if (app('config')->get('app.debug')) {
                throw $packageAssetNotFoundException;
            }

            report($packageAssetNotFoundException);

            return $url;
        }

        return $url.'?id='.$fingerprint;
    }

    /**
     * Get the fingerprint of a file from the manifest of its directory.
     *
     * @throws PackageAssetNotFoundException
     */
    private function fingerprint(string $directory, string $file): string
    {
        $manifest = $this->manifest($directory);

        if (! isset($manifest[$file])) {
            throw PackageAssetNotFoundException::missingEntry($directory, $file);
        }

        return $manifest[$file];
    }

    /**
     * Read the manifest of a directory, once.
     *
     * @return array<string, string>
     *
     * @throws PackageAssetNotFoundException
     */
    private function manifest(string $directory): array
    {
        if (isset($this->manifests[$directory])) {
            return $this->manifests[$directory];
        }

        $path = public_path('vendor/'.$directory.'/manifest.json');

        if (! is_file($path)) {
            throw PackageAssetNotFoundException::missingManifest($directory);
        }

        $manifest = json_decode((string) file_get_contents($path), true);

        if (! \is_array($manifest)) {
            throw PackageAssetNotFoundException::missingManifest($directory);
        }

        return $this->manifests[$directory] = $manifest;
    }
}
