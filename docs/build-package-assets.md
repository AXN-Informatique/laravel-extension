---
title: Build Package Assets
order: 5
---

Build Package Assets
====================

`resources/js/build-package-assets.mjs` is a Node module that builds the compiled assets of a package: the stylesheets and scripts its views load with [`package_asset()`](helpers.md#package_asset), ready to serve. Applications have nothing to compile for the package: they publish its `dist/` directory in `public/vendor/<package>`.

> **Internal tool.** This module is shared by the `build.mjs` of AXN packages. It comes with no backward compatibility promise: a minor release of this package may change the declaration it accepts or the files it produces. When a release does, its changelog says so, and each package rebuilds its `dist/` and raises its constraint on this package (see [When a release changes the produced files](#when-a-release-changes-the-produced-files)).


Usage
-----

The package requires this one with Composer, so the module is in its `vendor/` directory after `composer install`. Its `build.mjs`, at the root of the package, only declares what to produce:

```js
import * as esbuild from 'esbuild'
import * as sass from 'sass'
import { buildPackageAssets } from './vendor/axn/tool-kit-for-laravel/resources/js/build-package-assets.mjs'

await buildPackageAssets({
    root: import.meta.dirname,
    sass,
    esbuild,
    themes: {
        'admin/sb-admin': {
            'my-package-admin.js': {
                scripts: [
                    'node_modules/autosize/dist/autosize.js',
                    'resources/themes-admin/sb-admin/assets/js/my-package.js',
                ],
            },
            'my-package-admin.css': {
                sass: 'resources/themes-admin/sb-admin/assets/sass/my-package.scss',
            },
        },
    },
})
```

And its `package.json`:

```json
{
    "private": true,
    "scripts": {
        "build": "node build.mjs",
        "check": "node build.mjs --check"
    },
    "devDependencies": {
        "esbuild": "^0.28.2",
        "sass": "^1.108.2"
    }
}
```

- `npm run build` compiles everything and writes `dist/`.
- `npm run check` compiles everything in memory and compares it with `dist/`, without writing anything. It names each file that is missing, outdated or extra (a file of `dist/` that nothing produces any more) and exits with code 1. A test of the package can run it, so that a source changed without rebuilding fails the suite.

`build` never deletes a file: remove the extra files that `check` reports.


Options
-------

| Option | Description |
| --- | --- |
| `root` | Absolute path of the package root. Source paths are relative to it. |
| `themes` | Files to produce, by theme directory under `dist/` (`'sb-admin'`, `'admin/sb-admin'`...), then by file name. |
| `sass` | Dart Sass (`import * as sass from 'sass'`). Required when a file is a stylesheet. |
| `esbuild` | esbuild (`import * as esbuild from 'esbuild'`). Required when a file is a script. |
| `sassOptions` | Dart Sass options, merged over the defaults (`style: 'compressed'`, `loadPaths: ['<root>/node_modules']`). Options that only silence deprecation warnings (`quietDeps`, `silenceDeprecations`) do not change the stylesheet. |
| `check` | Compare instead of writing. Defaults to the presence of `--check` in the command arguments. |

Each file declares exactly one source:

- `scripts`: files concatenated in this order, joined by `;`, then minified by esbuild without bundling nor `format`. Top-level identifiers are not renamed, so the globals that the libraries set (`autosize`...) stay the ones the scripts expect. These are classic scripts, not modules.
- `sass`: a stylesheet compiled by Dart Sass. Since `node_modules` is a load path, import libraries without a tilde: `@import 'bootstrap/scss/functions';`.

An invalid declaration (no source, two sources, a missing compiler) throws before anything is compiled or written.


The `dist/` directory
---------------------

One directory per theme, each with a `manifest.json` that gives the md5 fingerprint of each of its files, in declaration order. This is the manifest that `package_asset()` reads:

```
dist/admin/sb-admin/
├── manifest.json        {"my-package-admin.js": "8fc0a9c6...", "my-package-admin.css": "1d2b8e44..."}
├── my-package-admin.css
└── my-package-admin.js
```

Commit `dist/` with the sources, and rebuild it in the same commit as a source change.


When a release changes the produced files
-----------------------------------------

The release of this package installed on a machine is the one that compiles. After a `composer update` that brings a release changing the produced files, `npm run check` reports files of `dist/` as outdated although no source of the package changed. Then, in the package:

1. Read this package's changelog for the installed release (`composer show axn/tool-kit-for-laravel`), and adapt `build.mjs` if the declaration changed.
2. Run `npm run build`, and check the pages that load the rebuilt files.
3. Raise the package's constraint on `axn/tool-kit-for-laravel`, in its `composer.json`, to that release (for example from `^11.10` to `^11.11`). On a machine still on an earlier release, the files compile differently, and `npm run check` reports `dist/` as outdated although nothing is wrong. Since `package_asset()` also makes this package a runtime dependency, the constraint applies to applications too: they upgrade this package along with the package being built.
4. Commit `composer.json`, `build.mjs` if it changed, and `dist/` together, then release the package, with a changelog entry such as "Requires axn/tool-kit-for-laravel 11.11".

When the package does not commit its `composer.lock`, run `composer update axn/tool-kit-for-laravel` on the other machines after pulling the new constraint: the local lock file still pins the earlier release, and `composer install` only warns that it is out of date.


Why the package passes sass and esbuild
---------------------------------------

The module imports nothing but Node built-in modules, and receives the compilers from the package:

- Node resolves the imports of a file from its real path. When this package is symlinked into `vendor/` during development, an import written in the module would look for its dependencies next to this package instead of the package being built.
- The package keeps control of the compiler versions its `dist/` depends on, in its own `package.json` and `package-lock.json`.
