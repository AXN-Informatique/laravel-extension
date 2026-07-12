# Tool Kit for Laravel

- Boîte à outils Laravel : helpers texte (`nl_to_br()`, `str_html()`…), nombres/formats (`number_formatted()`, `human_readable_bytes_size_si()`…), divers (`carbon()`, `mime_type_to_fa7_class()`…), directives Blade `@@nltobr`/`@@nltop`, composant `<x-required-field-marker />`, enums `AppEnv`/`BytesConvention`/`Civilities`.
- Chaque helper est protégé par `function_exists()` : l’application peut les surcharger ; les helpers de formatage utilisent la locale courante.
- Voir le dossier `docs/` du package pour la liste complète des helpers.
