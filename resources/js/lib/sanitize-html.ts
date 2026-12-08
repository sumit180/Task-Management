import DOMPurify from 'dompurify';

/**
 * Sanitizes rich-text HTML before it is rendered with dangerouslySetInnerHTML.
 * The server also sanitizes on save; this protects against older stored data.
 */
export function sanitizeHtml(html: string | null | undefined): string {
    if (!html) {
        return '';
    }

    return DOMPurify.sanitize(html, {
        USE_PROFILES: { html: true },
        FORBID_TAGS: [
            'style',
            'form',
            'input',
            'button',
            'textarea',
            'select',
            'iframe',
        ],
        FORBID_ATTR: ['style'],
    });
}
