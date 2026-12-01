<?php

// Only the rules this API uses; anything else falls back to the English messages.
return [
    'boolean' => ':Attribute harus bernilai benar atau salah.',
    'confirmed' => 'Konfirmasi :attribute tidak cocok.',
    'dimensions' => 'Ukuran :attribute tidak valid (maksimal 5000 x 5000 piksel).',
    'email' => ':Attribute harus berupa alamat email yang valid.',
    'file' => ':Attribute harus berupa berkas.',
    'image' => ':Attribute harus berupa gambar yang valid.',
    'integer' => ':Attribute harus berupa bilangan bulat.',
    'max' => [
        'array' => ':Attribute maksimal :max berkas.',
        'file' => ':Attribute maksimal :max KB.',
        'numeric' => ':Attribute maksimal :max.',
        'string' => ':Attribute maksimal :max karakter.',
    ],
    'mimes' => ':Attribute harus berformat JPG, PNG, atau WebP.',
    'min' => [
        'numeric' => ':Attribute minimal :min.',
        'string' => ':Attribute minimal :min karakter.',
    ],
    'required' => ':Attribute wajib diisi.',
    'password' => [
        'letters' => ':Attribute harus mengandung huruf.',
        'mixed' => ':Attribute harus mengandung huruf besar dan huruf kecil.',
        'numbers' => ':Attribute harus mengandung angka.',
        'symbols' => ':Attribute harus mengandung simbol.',
        'uncompromised' => ':Attribute ini pernah bocor di internet. Gunakan kata sandi lain.',
    ],
    'array' => ':Attribute harus berupa daftar.',
    'in' => ':Attribute tidak valid.',
    'uuid' => ':Attribute tidak valid.',
    'string' => ':Attribute harus berupa teks.',
    'turnstile' => 'Verifikasi keamanan gagal. Selesaikan tantangan Cloudflare lalu coba lagi.',
    'unique' => ':Attribute sudah terdaftar.',
    'uploaded' => ':Attribute gagal diunggah.',

    'attributes' => [
        'name' => 'nama',
        'email' => 'email',
        'password' => 'kata sandi',
        'title' => 'judul',
        'body' => 'isi',
        'image' => 'gambar',
        'images' => 'gambar',
        'images.*' => 'gambar',
        'status' => 'status',
        'remove_image' => 'hapus gambar',
        'page' => 'halaman',
        'token' => 'token',
        'turnstile_token' => 'verifikasi keamanan',
    ],
];
