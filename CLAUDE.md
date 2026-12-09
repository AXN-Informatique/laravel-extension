# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Package Overview

Tool Kit for Laravel is a utility package providing helpers, Blade directives, components, and enums for Laravel applications. It requires PHP 8.4+ and Laravel 12.x or 13.x.

**Namespace:** `Axn\ToolKit\`

## Development Commands

### Code Style & Quality

```bash
# Format code with Laravel Pint (PSR-12 + Laravel conventions)
./vendor/bin/pint

# Preview formatting changes without applying
./vendor/bin/pint --test

# Run Rector for automated refactoring and PHP modernization
./vendor/bin/rector

# Preview Rector changes without applying
./vendor/bin/rector --dry-run
```

### Tests

```bash
# Run the test suite (Pest 5 on Orchestra Testbench)
./vendor/bin/pest

# Run the tests of the build module alone (Node built-in test runner)
node --test 'tests/js/*.test.mjs'
```

Tests live in `tests/Feature` and boot the package through `tests/TestCase.php`. Only `package_asset()` and the build module are covered so far; the other helpers are still checked manually in a Laravel application that requires this package.

The build module is tested in `tests/js` with `node:test`, fake sass and esbuild objects and temporary directories: no npm dependency is needed. `tests/Feature/BuildPackageAssetsTest.php` runs them, so `./vendor/bin/pest` covers them (skipped when `node` is missing). A test that triggers a check failure must reset `process.exitCode` to 0, otherwise the runner exits with an error although every test passed.

## Architecture

### File Structure

- `src/helpers.php` - Global helper functions (auto-loaded via Composer)
- `src/ServiceProvider.php` - Registers Blade directives, components, views and the `PackageAsset` singleton
- `src/Enums/` - `AppEnv` (environment standardization) and `Civilities` (form titles)
- `src/MimeTypeToFontAwesomeIcon.php` - Static MIME type to FontAwesome icon mappings (FA5, FA6, FA7)
- `src/VersionNumber.php` - Semantic version to numeric ID conversion
- `src/PackageAsset.php` - Versioned URL of a compiled file published by a package in `public/vendor/<directory>` (`package_asset()` helper), read from its `manifest.json`; `PackageAssetNotFoundException` when the manifest or the entry is missing
- `src/Components/RequiredFieldMarker.php` - Blade component for form required indicators
- `resources/views/components/` - Blade view templates
- `resources/boost/` - Laravel Boost guidelines asset (AI context for consuming applications)
- `resources/js/build-package-assets.mjs` - Internal Node module shared by the `build.mjs` of AXN packages: compiles their assets in memory (concatenated scripts, Dart Sass stylesheets, or esbuild bundles of an entry point with options and plugins from the package), writes `dist/<theme>/` with an md5 `manifest.json` (the one `package_asset()` reads), or compares with `--check`. Imports only `node:*` modules: the package passes its own sass and esbuild. No backward compatibility promise: a release that changes the produced files says so in the changelog ("rebuild packages and raise their constraint"; procedure in `docs/build-package-assets.md`)

### Key Patterns

**Helper Functions:** All helpers in `src/helpers.php` are globally available. Each function is wrapped in `if (!function_exists(...))` to allow application overrides.

**Enums:** The `AppEnv` enum normalizes various environment name variations (e.g., "pre-prod", "preproduction" → `preprod`). Use `app_env_enum()` or `app_env_name()` helpers.

**MIME Type Mapping:** The `MimeTypeToFontAwesomeIcon` class contains static arrays mapping MIME types to FontAwesome classes. FA7 has the most granular mappings (format-specific icons like `fa-file-png`, `fa-file-mp3`).

### Code Style Conventions

Based on `pint.json` configuration:
- Laravel preset (PSR-12 base)
- Native function calls must use backslash prefix in namespaced code (`\array_map`, `\count`)
- Blank lines required before control flow statements (`if`, `return`, `throw`, etc.)
- Named classes require parentheses on `new`, anonymous classes do not

### Rector Rules

The package uses aggressive modernization via Rector:
- All PHP 8.4 features enabled
- Dead code removal, strict booleans, early returns
- Laravel-specific: Eloquent type hints, nullsafe operators, validation array syntax
- Skipped: `FirstClassCallableRector` (preserves `array_map('intval', ...)` style)

## Boost Guidelines Asset

The `resources/boost/guidelines/core.blade.php` file provides a summary of the package's API (helpers, directives, components, enums) intended for AI assistants in consuming applications. **This file must be kept in sync with the codebase**: when adding, removing, or renaming a helper, directive, component, or enum, update the Boost guidelines accordingly.

## Dependencies

- `composer/semver` - For parsing semantic versions in `semver_to_id()`
- `forxer/generic-term-translations-for-laravel` - Provides translated terms for localization features

## Internationalization

Number formatting helpers (`number_formatted()`, `human_readable_bytes_size()`) use the current application locale for decimal/thousands separators. Ensure Laravel's locale is properly configured.
