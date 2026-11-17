import React, { type PropsWithChildren } from 'react';
import { ScrollViewStyleReset } from 'expo-router/html';

/**
 * Web-only document shell: gives the browser tab and shared links the game's name, and
 * viewport-fit=cover so the layout can read the notch and home-indicator insets.
 */
export default function Root({ children }: PropsWithChildren) {
  return (
    <html lang="ar">
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, shrink-to-fit=no" />
        <title>هجر | مغامرة في قلب الأحساء</title>
        <meta name="description" content="هجر: لعبة مغامرات ثلاثية الأبعاد مستوحاة من تاريخ الأحساء وتراثها." />
        <meta property="og:title" content="هجر | مغامرة في قلب الأحساء" />
        <meta name="apple-mobile-web-app-title" content="هجر" />
        <ScrollViewStyleReset />
      </head>
      <body>{children}</body>
    </html>
  );
}
