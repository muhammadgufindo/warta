<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{{ $mailSubject }}</title>
</head>
<body style="margin:0;background:#f1f5f4;font-family:Geist,Segoe UI,Helvetica,Arial,sans-serif;color:#13201f;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f1f5f4;padding:32px 16px;">
  <tr><td align="center">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border:1px solid #dce5e3;border-radius:12px;">
      <tr><td style="background:#0b5563;border-radius:12px 12px 0 0;padding:18px 28px;color:#f1f7f6;font-family:Georgia,serif;font-size:26px;font-weight:400;">Warta</td></tr>
      <tr><td style="padding:28px;">
        <h1 style="margin:0 0 16px;font-size:20px;line-height:1.35;">{{ $heading }}</h1>
        @foreach ($lines as $line)
          <p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#33413f;">{{ $line }}</p>
        @endforeach
        <p style="margin:24px 0;">
          <a href="{{ $actionUrl }}" style="display:inline-block;background:#0b5563;color:#f1f7f6;text-decoration:none;font-weight:600;font-size:15px;padding:12px 22px;border-radius:8px;">{{ $actionLabel }}</a>
        </p>
        <p style="margin:0;font-size:13px;line-height:1.6;color:#5b6b69;">Jika tombol tidak berfungsi, salin tautan ini:<br><a href="{{ $actionUrl }}" style="color:#0b5563;word-break:break-all;">{{ $actionUrl }}</a></p>
        @if ($footnote)
          <p style="margin:20px 0 0;font-size:13px;line-height:1.6;color:#5b6b69;">{{ $footnote }}</p>
        @endif
      </td></tr>
    </table>
    <p style="margin:16px 0 0;font-size:12px;color:#7a8a88;">Email otomatis dari Warta. Mohon tidak membalas email ini.</p>
  </td></tr>
</table>
</body>
</html>
