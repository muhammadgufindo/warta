<?php

namespace App\Mail;

use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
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
    ) {}

    /**
     * Sends after the HTTP response, so the request never waits for SMTP. A delivery failure is
     * logged and never reaches the client.
     */
    public function sendAfterResponse(string $to): void
    {
        defer(function () use ($to) {
            try {
                Mail::to($to)->send($this);
            } catch (Throwable $e) {
                report($e);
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
