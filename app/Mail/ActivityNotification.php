<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class ActivityNotification extends Mailable
{
    use Queueable, SerializesModels;

    public $title;
    public $messageText;
    public $actionUrl;

    /**
     * Create a new message instance.
     */
    public function __construct(string $title, string $messageText, ?string $actionUrl = null)
    {
        $this->title = $title;
        $this->messageText = $messageText;
        $this->actionUrl = $actionUrl;
    }

    /**
     * Get the message envelope.
     */
    public function envelope(): Envelope
    {
        return new Envelope(
            subject: '[' . config('app.name') . '] ' . $this->title,
        );
    }

    /**
     * Get the message content definition.
     */
    public function content(): Content
    {
        return new Content(
            markdown: 'emails.activity',
        );
    }
}
