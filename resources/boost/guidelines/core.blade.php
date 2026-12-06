# Tool Kit for Laravel

- Boîte à outils Laravel : helpers texte (`nl_to_br()`, `str_html()`…), nombres/formats (`number_formatted()`, `human_readable_bytes_size_si()`…), divers (`carbon()`, `mime_type_to_fa7_class()`…), directives Blade `@@nltobr`/`@@nltop`, composant `<x-required-field-marker />`, enums `AppEnv`/`BytesConvention`/`Civilities`.
- Chaque helper est protégé par `function_exists()` : l’application peut les surcharger ; les helpers de formatage utilisent la locale courante.
- `package_asset('<package>/<dossier>', '<fichier>')` sert, versionnés, les fichiers compilés qu’un package publie dans `public/vendor/` (empreinte lue dans son `manifest.json`). Une `PackageAssetNotFoundException` se règle en republiant les fichiers (`php artisan vendor:publish --tag=<package>-dist --force`), pas en remplaçant l’appel par `asset()` ou `mix()`.
- Voir le dossier `docs/` du package pour la liste complète des helpers.
