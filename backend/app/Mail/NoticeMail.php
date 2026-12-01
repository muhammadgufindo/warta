<?php

namespace App\Mail;

use App\Logging\JsonLineFormatter;
use App\Support\Audit;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Throwable;

use function Illuminate\Support\defer;

// One simple branded layout for every transactional email (HTML plus a plain-text part).
class NoticeMail extends Mailable
{
    /**
     * @param  list<string>  $lines
     */
    public function __construct(
        public string $mailSubject,
        public string $heading,
        public array $lines,
        public string $actionLabel,
        public string $actionUrl,
        public ?string $footnote = null,
        public string $notificationType = 'notice',
    ) {}

    /**
     * Sends after the HTTP response, so the request never waits for SMTP. A delivery failure is
     * logged and never reaches the client.
     */
    public function sendAfterResponse(string $to): void
    {
        defer(function () use ($to) {
            // The recipient is masked; the request ID (shared log context) ties it to the request.
            $fields = ['notificationType' => $this->notificationType, 'recipient' => Audit::maskEmail($to)];
            $startedAt = hrtime(true);

            try {
                Mail::to($to)->send($this);
                Log::info('Email delivered to the SMTP server', ['event' => 'email.delivery.succeeded', ...$fields, 'durationMs' => round((hrtime(true) - $startedAt) / 1e6, 2)]);
            } catch (Throwable $e) {
                Log::error('Email delivery failed', ['event' => 'email.delivery.failed', ...$fields, 'durationMs' => round((hrtime(true) - $startedAt) / 1e6, 2), 'error' => JsonLineFormatter::error($e)]);
            }
        });
    }

    public function envelope(): Envelope
    {
        return new Envelope(subject: $this->mailSubject);
    }

    public function content(): Content
    {
        return new Content(view: 'mail.notice', text: 'mail.notice-text');
    }
}
