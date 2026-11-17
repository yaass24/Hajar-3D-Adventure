import React, { type PropsWithChildren } from 'react';
import { ScrollViewStyleReset } from 'expo-router/html';

// Keep the page itself still while the game is played: no pull-to-refresh, rubber-band scroll,
// double-tap zoom or text selection when a thumb drags across the screen.
const PAGE_STYLE = `
html, body { overscroll-behavior: none; }
body { touch-action: manipulation; -webkit-tap-highlight-color: transparent; -webkit-touch-callout: none; }
canvas { touch-action: none; outline: none; }
`;

/** Web-only document shell: page title, mobile viewport and page-level touch behaviour. */
export default function Root({ children }: PropsWithChildren) {
  return (
    <html lang="ar">
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        {/* viewport-fit=cover lets the layout read the notch and home-indicator insets. */}
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, shrink-to-fit=no" />
        <title>هجر | مغامرة في قلب الأحساء</title>
        <meta name="description" content="هجر: لعبة مغامرات ثلاثية الأبعاد مستوحاة من تاريخ الأحساء وتراثها." />
        <meta property="og:title" content="هجر | مغامرة في قلب الأحساء" />
        <meta name="apple-mobile-web-app-title" content="هجر" />
        <meta name="mobile-web-app-capable" content="yes" />
        <ScrollViewStyleReset />
        <style dangerouslySetInnerHTML={{ __html: PAGE_STYLE }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
