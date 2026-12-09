Changelog
=========

11.11.0 (2026-12-09)
--------------------

- Added a `bundle` output to the build module (`resources/js/build-package-assets.mjs`): an entry point bundled by esbuild with its imports, with options and plugins from the package; source maps are refused
- The build module now checks each declared source (non-empty paths, `esbuildOptions` object, compiler function) before compiling anything
- `scripts` and `sass` outputs are unchanged: packages built with 11.10 have nothing to rebuild


11.10.1 (2026-12-07)
--------------------

- Documented what a package does when a release changes the files produced by the build module: rebuild its `dist/` and raise its constraint on this package (`docs/build-package-assets.md`)


11.10.0 (2026-12-07)
--------------------

- Added an internal module to build the assets of AXN packages (`resources/js/build-package-assets.mjs`): in-memory compilation, md5 manifest, `--check` mode


11.9.0 (2026-12-06)
-------------------

- Added `package_asset()` helper: versioned URL of a compiled file published by a package in `public/vendor/<directory>`, read from its `manifest.json`
- Added a test suite (Pest on Orchestra Testbench)


11.8.0 (2026-09-02)
-------------------

- Widened the `forxer/generic-term-translations-for-laravel` constraint (+ `^2.0`)


11.7.1 (2026-07-12)
-------------------

- Slimmed Boost guidelines to pointer + critical pitfalls (details covered by the docs)


11.7.0 (2026-05-05)
-------------------

- Added `BytesConvention` enum (`si`, `iec`) for byte size formatting
- Added optional `BytesConvention` parameter to `human_readable_bytes_size()` (defaults to `null` to preserve legacy behavior: base 1024 with decimal labels)
- Added `human_readable_bytes_size_si()` helper (base 1000, labels kB/MB/GB/TB) for end-user display matching storage vendor conventions
- Added `human_readable_bytes_size_iec()` helper (base 1024, labels KiB/MiB/GiB/TiB) for proper binary display
- Bumped `forxer/generic-term-translations-for-laravel` requirement to `^1.12` for new IEC unit translations


11.6.0 (2026-04-10)
-------------------

- Added `trans_lcfirst()` helper


11.5.2 (2026-04-06)
-------------------

- Fixed implicit float to int conversion warning in `compute_dec_to_time()` (PHP 8.4)


11.5.1 (2026-03-23)
-------------------

- Added typed array constants to AppEnv enum (PHP 8.3)
- Reformatted Boost guidelines to match official Laravel pattern
- Documented AppEnv::nameStringFromValue() method


11.5.0 (2026-03-19)
-------------------

- Added support for Laravel 13


11.4.0 (2026-03-03)
-------------------

- Added Laravel Boost guidelines asset


11.3.1 (2026-01-01)
-------------------

- Added YAML front-matter to documentation files


11.3.0 (2025-12-20)
-------------------

- Added `nl_to_p_flat()` helper and `@nltopflat` Blade directive
- Added `nl_to_br_compact()` helper and `@nltobrcompact` Blade directive
- PHP 8.4 modernization: use `array_all()`, `array_find()` and `mb_ucfirst()`
- Documentation improvements


11.2.1 (2025-10-07)
-------------------

- Documentation improvements


11.2.0 (2025-10-07)
-------------------

- Added `$trimZeroDecimals` parameter to `number_formatted()` helper to optionally hide trailing zeros
- Added `$trimZeroDecimals` parameter to `human_readable_bytes_size()` helper (delegates to `number_formatted()`)
- Documentation improvements


11.1.0 (2025-09-03)
-------------------

- Added `mime_type_to_fa6_class()` helper
- Added `mime_type_to_fa7_class()` helper
- Enrichment of mime types and FA7 icons
- Added common MimeTypeToFontAwesomeIcon class


11.0.0 (2025-03-13)
-------------------

- Minimum PHP version increased to 8.4
- Minimum Laravel version increased to 12
- Removed deprecated functions in 10.x
    - `number_formated()` replaced by `number_formatted()`
    - `number_fr()` replaced by `number_formatted()`
    - `semverToId()` replaced by `semver_to_id()`


10.3.2 (2025-02-09)
-------------------

- Deprecated `number_formated()` helper in favor of `number_formatted()`
- Deprecated `number_fr()` helper in favor of `number_formatted()`


10.3.1 (2024-10-17)
-------------------

- Documentation improvements


10.3.0 (2024-09-27)
-------------------

- Added ability to pass self `AppEnv` enum instance to `AppEnv::from()` method
- Added `AppEnv::name(self|string $name): string` method
- Added `app_env_enum()` helper
- Added `app_env_name()` helper
- Deprecated `semverToId()` helper in favor of `semver_to_id()` helper


10.2.0 (2024-09-05)
-------------------

- Added AppEnv enum


10.1.0 (2024-06-10)
-------------------

- Added Civilities enum


10.0.3 (2024-05-29)
-------------------

- Fix regression 2 in `convert_dec_to_time()` that would not accept NON-STRING values anymore.


10.0.2 (2024-05-27)
-------------------

- Fix regression in `convert_dec_to_time()` helper with `str_pad`


10.0.1 (2024-05-27)
-------------------

- Force float type after `str_replace` in `compute_dec_to_time()` helper


10.0.0 (2024-04-01)
-------------------

- Now requires Laravel 10 or greater
- Now requires PHP 8.2 or greater


9.1.0 (2024-01-17)
------------------

- Added `VersionNumber` class and `semverToId()` helper
- Added execution of code quality tools (Pint and Rector)


9.0.4 (2023-12-12)
------------------

- Typo in UPGRADE.md


9.0.3 (2023-08-28)
------------------

- Improved explanations for updating to version 9.x


9.0.2 (2023-05-11)
------------------

- New fix for loading components views


9.0.1 (2023-05-04)
------------------

- Views should be declared (and with the good hint path)


9.0.0 (2023-05-01)
------------------

- Renammed package from `axn/laravel-extension` to `axn/tool-kit-for-laravel`
- Replaced `axn/laravel-common-languages-terms` by `forxer/generic-term-translations-for-laravel`
- Removed use of deprecated `laravelcollective/html` package, so:
    - Removed Form::macro `labelRequired`
    - Removed Html::macro `requiredMarker`
    - Removed Html::macro `infoRequiredFields`
    - Removed Html::macro `requiredCharacter`
- Added `<x-required-field-marker />` component


8.1.0 (2023-02-20)
------------------

- Added support for Laravel 10


8.0.0 (2022-08-14)
------------------

- Removed support of Laravel 7 and earlier
- Removed support of PHP 7 and earlier
- Removed deprecated hassection blade directive, use native @hasSection instead
- Removed deprecated endhassection blade directive, use native @endif instead
- Removed deprecated doesnthavesection blade directive, use native @sectionMissing instead
- Removed deprecated enddoesnthavesection blade directive, use native @endif instead


7.7.2 (2022-08-12)
------------------

- Added `visually-hidden` class to `requiredMarker` html macro for Bootstrap 5

7.7.1 (2022-06-08)
------------------

- Fixed import of `ReflectionClass` in helpers file

7.7.0 (2022-06-08)
------------------

- Added `is_valid_model()` helper

7.6.0 (2022-02-11)
------------------

- Added support for Laravel 9

7.5.2 (2022-01-23)
------------------

- Deprecated `@hassection` will be removed in 8.0.0 ; use native `@hasSection` instead
- Deprecated `@doesnthavesection` will be removed in 8.0.0 ; use native `@sectionMissing` instead
- As the methods are called in the `boot()` method of the service provider, there is no need to check if the required services are loaded

7.5.1 (2021-06-17)
------------------

- Missing return directive

7.5.0 (2021-06-17)
------------------

- Added nl_to_br() helper

7.4.0 (2021-01-06)
------------------

- Added trans_ucfirst() helper

7.3.0 (2020-11-09)
------------------

- Added mime_type_to_fa5_class() helper

7.2.0 (2020-09-24)
------------------

- Added support for Laravel 8

7.1.1 (2020-03-05)
------------------

- Fixed dependencies constraints

7.1.0 (2020-03-04)
------------------

- Added support for Laravel 7

7.0.0 (2019-12-27)
------------------

- Added support for Laravel 6
- Droped support for Laravel 5.7 and older

6.9.0 (2019-03-07)
------------------

- Added support for Laravel 5.8

6.8.0 (2018-11-19)
------------------

- Added `Html::requiredCharacter()` html macro
- Removed the dependency on FontAwesome for requiredMarker

6.7.0 (2018-11-01)
------------------

- Added `number_formated()` helper
- Added `human_readable_bytes_size()` helper

6.6.0 (2018-10-29)
------------------

- Added `linebreaks()` helper
- Fixed declaration of `str_html()` helper

6.5.0 (2018-10-04)
------------------

- Added `str_html()` helper
- Removed unused `dump_get()` helper

6.4.0 (2018-09-25)
------------------

- Added pattern parameter to `convert_dec_to_time()` helper
- Fix `compute_dec_to_time()` with list() called

6.3.0 (2018-09-25)
------------------

- Added `compute_dec_to_time()` helper

6.2.0 (2018-09-20)
------------------

- Added `convert_dec_to_time()` helper

6.1.0 (2018-09-11)
------------------

- Added support for Laravel 5.7

6.0.1 (2018-09-03)
------------------

- Fixed carbon() helper

6.0.0 (2018-07-20)
------------------

- Now contains only helpers, Blade directives and macros (Database has been moved to axn/laravel-database-extension)
- Blade directives `@hasyield` and `@doesnthaveyield` have been renamed `@hassection` and `@doesnthavesection`
- Helpers `dump_put()` and `v()` have been removed

5.4.1 (2018-07-20)
------------------

- Fixed `carbon()` helper compatibility with Laravel < 5.5

5.4.0 (2018-07-13)
------------------

- Added number_fr() helper
- Rewrite carbon() helper
- Database :
    * joinRel : support des conditions additionnelles définies sur les relations
    * Possibilité de désactiver l'ordre par défaut défini sur le modèle

5.3.0 (2018-07-04)
------------------

- Added Laravel 5.6.* support
- Database :
    * joinRel : possibilité d'ajouter des conditions additionnelles

5.2.0 (2017-10-01)
------------------

- Added support for Laravel 5.5

5.1.1 (2017-06-02)
------------------

- Database
    * fixed DB connection resolver
    * fixed Eloquent builder joinRel

5.1.0 (2017-02-06)
------------------

- Schema Builder : InnoDB as default engine

5.0.0 (2017-01-31)
------------------

- Added Laravel 5.4.* support

4.1.0 (2016-12-21)
------------------

- Added `Html::requiredMarker()` html macro
- Fixed translations (really)

4.0.2 (2016-12-21)
------------------

- Fixed translations

4.0.1 (2016-12-20)
------------------

- &nbsp; before required mark

4.0.0 (2016-12-20)
------------------

- Renamed `hasYield` into `hasyield` - **bbc**
- Renamed `hasNotYield` into `doesnthaveyield` - **bbc**
- Added `@endhasyield` directive
- Added `@enddoesnthaveyield` directive
- Added `@nltop()` directive
- Added `@nltobr()` directive
- Added `nl_to_p()` helper
- Added `Form::labelRequired()` form macro
- Added `Html::infoRequiredFields()` html macro

3.2.0 (2016-12-01)
------------------

- Added Laravel 5.3.* support

3.1.0 (2016-11-30)
------------------

- Added Laravel 5.2.* support

3.0.1 (2016-10-31)
------------------

- Moved to Github

3.0.0 (2016-10-08)
------------------

- Removed Laravel <= 5.1 compatibilities - **bbc**
- Added logs configurator

2.2.1 (2016-04-14)
------------------

- Fixed Laravel v5.0 compatibility

2.2.0 (2016-04-14)
------------------

- Database :
    * Ajout macro "orderByNatural" au Query Builder.
    * ModelTrait : nouvelles options disponibles pour ORDER BY par défaut.

2.1.4 (2016-03-22)
------------------

- Source code released with the MIT license
- Added license file

2.1.3 (2016-03-03)
------------------

- Database : bind() à la place de singleton() pour enregistrer MySqlConnection.

2.1.2 (2016-02-23)
------------------

- Database :
    * ModelTrait::createMany() : limitation du nombre d'enregistrements par requête (50 par défaut).
    * Désactivation de l'ORDER BY par défaut si jointure.

2.1.1 (2016-01-13)
------------------

- Fix compatibilité Laravel v5.0
- laravel/framework en dépendance au lieu de illuminate/support

2.1.0 (2016-01-13)
------------------

- Ajout de directives personnalisées hasYield et hasNotYield à Blade

2.0.0 (2016-01-12)
------------------

- Ajout d'un provider pour enregistrer toutes les commandes.
- Ajout d'un provider pour enregistrer tous les providers et alias.
- Ajout d'un fichier de bootstrap pour modifier le handler du dumper de Symfony.
- Database :
    * Renommage du trait "Model" en "ModelTrait". - **bbc**
    * Ajout des méthodes rightJoinRel() et rightJoinRelWithTrashed() au builder.
- Foundation/Console :
    * Suppression du trait "Kernel" (solution non convainquante). - **bbc**
    * Commande MigrateTest : renommage, déplacement, ajout/renommage d'options.
- Foundation/Testing :
    * Renommage du trait "NestedViewsAssertions" en "NestedViewsAssertionsTrait".
- Helpers :
    * Suppression de vd() - Utiliser dump() à la place.
    * Suppression de dw() - Utiliser dump_put() à la place.
    * Suppression de dump_html() - Utiliser dump_get() à la place.
    * Simplification de v().
    * Suppression de vv() - Utiliser data_get() à la place.
    * Ajout du helper collect_models().

1.2.4 (2015-11-30)
------------------

- Foundation/Console : ajout de l'extension du ConsoleKernel (trait).

1.2.3 (2015-11-24)
------------------

- Helper d() renommé dump_html() pour avoir un nom plus parlant, et utilisation
  du HtmlDumper pour avoir un retour HTML même en console.

1.2.2 (2015-11-23)
------------------

- Helper dump() renommé d() car nom déjà utilisé par Symfony...

1.2.1 (2015-11-23)
------------------

- Helper dump() : ob_get_clean() et non ob_end_clean().

1.2.0 (2015-11-23)
------------------

- Database : ajout de la possibilité de spécifier un ordre par défaut.
- Foundation/Console : ajout de la commande artisan "optimize:clear".
- Foundation/Console : suppression de "clear-compiled" de la commande "optimize:all".
- Foundation/Console : affichage de la trace si exception catched dans la commande "migrate:test".
- Ajout du helper dump().
- Nettoyage commentaires.

1.1.0 (2015-10-26)
------------------

- Ajout du helper vv().

1.0.1 (2015-10-22)
------------------

- Changements mineurs au niveau des couleurs en console.
- Correction du retour de la fonction helper v().

1.0.0 (2015-09-08)
------------------

- First release.
