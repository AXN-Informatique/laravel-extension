<?php

declare(strict_types=1);

use Illuminate\Support\Facades\Process;
use Symfony\Component\Process\ExecutableFinder;

/*
 * Le module de build des assets des packages (resources/js/build-package-assets.mjs)
 * est du JavaScript : ses tests tournent sous le lanceur intégré de Node, dans
 * tests/js. Ce test les lance pour que la suite du package les couvre, et les
 * saute en le disant quand node est absent.
 */

it('fait passer les tests du module de build des packages', function (): void {
    if ((new ExecutableFinder())->find('node') === null) {
        $this->markTestSkipped('node est absent : les tests du module de build ne peuvent pas tourner.');
    }

    $result = Process::path(dirname(__DIR__, 2))->run(['node', '--test', 'tests/js/*.test.mjs']);

    expect($result->successful())->toBeTrue($result->errorOutput().$result->output());
});
