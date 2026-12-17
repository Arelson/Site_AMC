import DOMPurify from 'dompurify';

// Remove scripts, handlers inline (onerror=...), javascript: URLs etc. de HTML vindo da API.
// Mantém a formatação normal do editor (títulos, listas, tabelas, imagens, links, classes e data-*).
export const sanitizeHtml = (html) =>
  DOMPurify.sanitize(html || '', {
    USE_PROFILES: { html: true },
    ADD_ATTR: ['target'],
  });
