<?php

declare(strict_types=1);

use Axn\ToolKit\PackageAssetNotFoundException;
use Illuminate\Support\Facades\Exceptions;
use Illuminate\Support\Facades\File;

/*
 * package_asset() rend l'URL d'un fichier compilé qu'un package publie dans
 * public/vendor/<dossier>, suivie de l'empreinte lue dans le manifest.json
 * publié à côté. Quand il manque quelque chose, il se comporte comme mix() :
 * une exception en débogage, sinon l'erreur signalée et l'URL sans empreinte.
 */

beforeEach(function (): void {
    $this->publicPath = sys_get_temp_dir().'/tool-kit-package-asset-'.bin2hex(random_bytes(4));
    $this->app->usePublicPath($this->publicPath);
});

afterEach(function (): void {
    File::deleteDirectory($this->publicPath);
});

/**
 * Publie un manifeste dans public/vendor/<dossier>.
 *
 * @param  array<string, string>|string  $manifest
 */
function publishPackageManifest(string $directory, array|string $manifest): void
{
    File::ensureDirectoryExists(public_path('vendor/'.$directory));

    File::put(
        public_path('vendor/'.$directory.'/manifest.json'),
        is_array($manifest) ? json_encode($manifest, JSON_THROW_ON_ERROR) : $manifest,
    );
}

it('rend l’URL du fichier suivie de son empreinte', function (): void {
    publishPackageManifest('users-access/admin', ['users-access-admin.js' => 'abc123']);

    expect(package_asset('users-access/admin', 'users-access-admin.js'))
        ->toBe(asset('vendor/users-access/admin/users-access-admin.js').'?id=abc123');
});

it('accepte un dossier entouré de barres obliques', function (): void {
    publishPackageManifest('menus', ['menus.css' => 'def456']);

    expect(package_asset('/menus/', 'menus.css'))
        ->toBe(asset('vendor/menus/menus.css').'?id=def456');
});

it('ne lit le manifeste qu’une fois', function (): void {
    publishPackageManifest('menus', ['menus.css' => 'premiere']);

    package_asset('menus', 'menus.css');

    // Une nouvelle publication n'est vue qu'avec un nouveau conteneur, comme
    // pour mix() : sous Octane, il faut redémarrer les workers.
    publishPackageManifest('menus', ['menus.css' => 'seconde']);

    expect(package_asset('menus', 'menus.css'))->toEndWith('?id=premiere');
});

it('lève une exception en débogage quand le manifeste manque, avec la commande de publication', function (): void {
    config(['app.debug' => true]);

    package_asset('users-access/admin', 'users-access-admin.js');
})->throws(
    PackageAssetNotFoundException::class,
    'php artisan vendor:publish --tag=users-access-dist --force',
);

it('lève une exception en débogage quand le fichier manque au manifeste', function (): void {
    config(['app.debug' => true]);
    publishPackageManifest('menus', ['menus.css' => 'def456']);

    package_asset('menus', 'menus.js');
})->throws(PackageAssetNotFoundException::class, 'menus.js');

it('lève une exception en débogage quand le manifeste est illisible', function (): void {
    config(['app.debug' => true]);
    publishPackageManifest('menus', '{pas du json');

    package_asset('menus', 'menus.css');
})->throws(PackageAssetNotFoundException::class);

it('signale l’erreur et rend l’URL sans empreinte hors débogage', function (?string $manifest): void {
    config(['app.debug' => false]);
    Exceptions::fake();

    if ($manifest !== null) {
        publishPackageManifest('menus', $manifest);
    }

    expect(package_asset('menus', 'menus.js'))->toBe(asset('vendor/menus/menus.js'));

    Exceptions::assertReported(PackageAssetNotFoundException::class);
})->with([
    'manifeste absent' => [null],
    'fichier absent du manifeste' => ['{"menus.css": "def456"}'],
]);
