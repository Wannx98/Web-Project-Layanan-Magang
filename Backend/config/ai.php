<?php

return [

    'ollama' => [

        'url' => env(
            'OLLAMA_URL',
            'http://127.0.0.1:11434'
        ),

        'model' => env(
            'OLLAMA_MODEL',
            'qwen2.5:3b'
        ),

        'timeout' => (int) env(
            'OLLAMA_TIMEOUT',
            120
        ),

    ],

];
