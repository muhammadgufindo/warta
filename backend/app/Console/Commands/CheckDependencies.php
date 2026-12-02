<?php

namespace App\Console\Commands;

use App\Logging\JsonLineFormatter;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Redis;
use Throwable;

/**
 * Logs whether PostgreSQL, Redis, and the SMTP server are reachable when the container starts
 * (startup.dependency.connected / startup.dependency.connection_failed, as in Gazpro).
 * It only reports; startup continues either way.
 */
class CheckDependencies extends Command
{
    protected $signature = 'warta:check-dependencies';

    protected $description = 'Log the connection state of PostgreSQL, Redis, and SMTP';

    public function handle(): int
    {
        $this->check('postgres', fn () => DB::select('select 1'));
        $this->check('redis', fn () => Redis::ping());
        $this->check('smtp', function () {
            $host = (string) config('mail.mailers.smtp.host');
            $port = (int) config('mail.mailers.smtp.port');
            $socket = @fsockopen($host, $port, $code, $message, 3);
            if ($socket === false) {
                throw new \RuntimeException("Cannot reach {$host}:{$port} ({$message})");
            }
            fclose($socket);
        });

        return self::SUCCESS;
    }

    private function check(string $dependency, callable $probe): void
    {
        $startedAt = hrtime(true);
        $fields = ['dependency' => $dependency, 'pid' => getmypid()];

        try {
            $probe();
            Log::info('Startup dependency connected', ['event' => 'startup.dependency.connected', ...$fields, 'durationMs' => round((hrtime(true) - $startedAt) / 1e6, 2)]);
        } catch (Throwable $e) {
            Log::error('Startup dependency connection failed', ['event' => 'startup.dependency.connection_failed', ...$fields, 'durationMs' => round((hrtime(true) - $startedAt) / 1e6, 2), 'error' => JsonLineFormatter::error($e)]);
        }
    }
}
