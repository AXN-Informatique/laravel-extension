<?php

declare(strict_types=1);

namespace Axn\ToolKit\Tests;

use Axn\ToolKit\ServiceProvider;
use Orchestra\Testbench\TestCase as BaseTestCase;

abstract class TestCase extends BaseTestCase
{
    protected function getPackageProviders($app): array
    {
        return [
            ServiceProvider::class,
        ];
    }
}
