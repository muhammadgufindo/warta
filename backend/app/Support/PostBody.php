<?php

namespace App\Support;

use DOMDocument;
use DOMElement;
use DOMNode;
use DOMText;

/**
 * Post bodies are rich text from the editor. Incoming HTML is rebuilt from scratch with an
 * allowlist (never "cleaned in place"): only the tags below survive, every attribute is
 * dropped except a validated href on links, and anything else is unwrapped to its text or,
 * for scripts and embeds, removed with its content. Plain text (API clients) becomes
 * paragraphs.
 */
final class PostBody
{
    public const MAX_TEXT = 10000;

    private const BLOCKS = ['p', 'h2', 'h3', 'ul', 'ol', 'li', 'blockquote', 'pre'];

    private const INLINE = ['strong', 'em', 'u', 's', 'code', 'a', 'br'];

    // Same meaning, canonical tag.
    private const ALIASES = ['b' => 'strong', 'i' => 'em', 'strike' => 's', 'del' => 's', 'h1' => 'h2', 'h4' => 'h3', 'h5' => 'h3', 'h6' => 'h3'];

    // Removed together with everything inside them.
    private const DROP = ['script', 'style', 'iframe', 'object', 'embed', 'noscript', 'template', 'svg', 'math', 'form', 'input', 'button', 'textarea', 'select', 'img', 'video', 'audio', 'head', 'title', 'meta', 'link'];

    public static function sanitize(string $input): string
    {
        $input = trim($input);

        if ($input === '') {
            return '';
        }

        // Without any real tag the input is plain text (API clients); "a < b" stays text.
        if (preg_match('#</?(?:p|h[1-6]|ul|ol|li|blockquote|pre|code|strong|b|em|i|u|s|strike|del|a|br|div|span|font|script|style|iframe|img|svg)\b#i', $input) !== 1) {
            return self::fromPlainText($input);
        }

        $source = new DOMDocument;
        $previous = libxml_use_internal_errors(true);
        $source->loadHTML('<?xml encoding="utf-8"?><body>'.$input.'</body>', LIBXML_NONET | LIBXML_NOERROR | LIBXML_NOWARNING);
        libxml_clear_errors();
        libxml_use_internal_errors($previous);

        $output = new DOMDocument('1.0', 'UTF-8');
        $root = $output->createElement('div');
        $output->appendChild($root);

        $body = $source->getElementsByTagName('body')->item(0);
        if ($body !== null) {
            foreach (iterator_to_array($body->childNodes) as $child) {
                self::copy($child, $root, $output);
            }
        }

        self::wrapLooseInline($root, $output);

        $html = '';
        foreach ($root->childNodes as $child) {
            $html .= $output->saveHTML($child);
        }

        // Editors leave empty paragraphs behind; they carry no content.
        $html = (string) preg_replace('#<p>(?:\s|&nbsp;|<br>)*</p>#u', '', $html);

        return trim($html);
    }

    public static function fromPlainText(string $text): string
    {
        $paragraphs = preg_split('/\R{2,}/u', trim(str_replace("\r\n", "\n", $text))) ?: [];

        return implode('', array_map(
            fn (string $p) => '<p>'.nl2br(htmlspecialchars(trim($p), ENT_QUOTES | ENT_HTML5, 'UTF-8'), false).'</p>',
            array_filter($paragraphs, fn (string $p) => trim($p) !== ''),
        ));
    }

    // Readable text of a body, with block boundaries kept as spaces.
    public static function text(string $html): string
    {
        $spaced = (string) preg_replace('#<(br|/p|/h2|/h3|/li|/blockquote|/pre)\b[^>]*>#i', ' ', $html);

        return trim((string) preg_replace('/\s+/u', ' ', html_entity_decode(strip_tags($spaced), ENT_QUOTES | ENT_HTML5, 'UTF-8')));
    }

    // List excerpt: at most 200 characters, ending on a whole word with an ellipsis.
    public static function excerpt(string $html): string
    {
        $text = self::text($html);

        if (mb_strlen($text) <= 200) {
            return $text;
        }

        $cut = mb_substr($text, 0, 200);
        $space = mb_strrpos($cut, ' ');

        return rtrim($space === false ? $cut : mb_substr($cut, 0, $space), " ,.;:-–—").'…';
    }

    // Text and inline tags directly at the top level (from an unwrapped <div>) go into paragraphs.
    private static function wrapLooseInline(DOMElement $root, DOMDocument $output): void
    {
        $paragraph = null;
        foreach (iterator_to_array($root->childNodes) as $child) {
            $isBlock = $child instanceof DOMElement && in_array($child->tagName, self::BLOCKS, true);

            if ($isBlock) {
                $paragraph = null;

                continue;
            }

            if ($paragraph === null) {
                if ($child instanceof DOMText && trim($child->nodeValue ?? '') === '') {
                    $root->removeChild($child);

                    continue;
                }
                $paragraph = $output->createElement('p');
                $root->insertBefore($paragraph, $child);
            }

            $paragraph->appendChild($child);
        }
    }

    private static function copy(DOMNode $node, DOMNode $parent, DOMDocument $output): void
    {
        if ($node instanceof DOMText) {
            $parent->appendChild($output->createTextNode($node->nodeValue ?? ''));

            return;
        }

        if (! $node instanceof DOMElement) {
            return; // Comments, processing instructions, CDATA.
        }

        $tag = strtolower($node->tagName);
        $tag = self::ALIASES[$tag] ?? $tag;

        if (in_array($tag, self::DROP, true)) {
            return;
        }

        if (! in_array($tag, self::BLOCKS, true) && ! in_array($tag, self::INLINE, true)) {
            // Unknown wrappers (div, span, font, …): keep the children, lose the tag.
            foreach (iterator_to_array($node->childNodes) as $child) {
                self::copy($child, $parent, $output);
            }

            return;
        }

        $element = $output->createElement($tag);

        if ($tag === 'a') {
            $href = self::safeHref($node->getAttribute('href'));
            if ($href === null) {
                foreach (iterator_to_array($node->childNodes) as $child) {
                    self::copy($child, $parent, $output);
                }

                return;
            }
            $element->setAttribute('href', $href);
            $element->setAttribute('rel', 'noopener noreferrer nofollow');
            $element->setAttribute('target', '_blank');
        }

        foreach (iterator_to_array($node->childNodes) as $child) {
            self::copy($child, $element, $output);
        }

        $parent->appendChild($element);
    }

    // Only absolute http(s) and mailto links; control characters and spaces are removed first,
    // so "java\tscript:" and similar tricks cannot pass.
    private static function safeHref(string $href): ?string
    {
        $href = (string) preg_replace('/[\x00-\x20\x7F]+/', '', html_entity_decode($href, ENT_QUOTES | ENT_HTML5, 'UTF-8'));

        if (strlen($href) > 2000 || preg_match('#^(https?://[^\s]+|mailto:[^\s]+)$#i', $href) !== 1) {
            return null;
        }

        return $href;
    }
}
