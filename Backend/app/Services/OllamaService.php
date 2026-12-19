<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;
use RuntimeException;
use Throwable;

class OllamaService
{
    /**
     * Mengirim prompt ke model AI lokal melalui Ollama.
     */
    public function generate(string $prompt): string
    {
        $url = rtrim(
            config('ai.ollama.url'),
            '/'
        );

        $model = config('ai.ollama.model');

        $timeout = config('ai.ollama.timeout', 120);

        try {
            $response = Http::timeout($timeout)
                ->post($url . '/api/generate', [
                    'model' => $model,
                    'prompt' => $prompt,
                    'stream' => false,
                    'format' => 'json',
                ]);

            $response->throw();

            $result = $response->json('response');

            if (!is_string($result) || trim($result) === '') {
                throw new RuntimeException(
                    'AI tidak memberikan hasil yang valid.'
                );
            }

            return $result;

        } catch (Throwable $e) {
            report($e);

            throw new RuntimeException(
                'Gagal menghubungi AI lokal. Pastikan Ollama berjalan dan model sudah tersedia.',
                0,
                $e
            );
        }
    }
}
