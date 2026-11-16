import React, { useEffect, useRef, useState } from 'react';
import { Alert, Linking } from 'react-native';
import { WebView } from 'react-native-webview';
import { GeographicMapProps, MAP_COPYRIGHT_URL, MAP_DOCUMENT } from './document';

export default function GeographicMap({ value, onEvent }: GeographicMapProps) {
  const ref = useRef<WebView<unknown>>(null);
  const [initialized, setInitialized] = useState(false);
  useEffect(() => {
    if (initialized) ref.current?.injectJavaScript(`window.applyView && window.applyView(${JSON.stringify(value)});true;`);
  }, [value, initialized]);
  return <WebView<unknown> ref={ref} source={{ html: MAP_DOCUMENT }} style={{ flex: 1 }}
    applicationNameForUserAgent="HAJAR/1.0"
    cacheEnabled cacheMode="LOAD_DEFAULT" incognito={false}
    originWhitelist={['*']} javaScriptEnabled geolocationEnabled={false}
    setSupportMultipleWindows={false}
    onShouldStartLoadWithRequest={request => request.url === 'about:blank' || request.url.startsWith('about:blank#')}
    onError={() => onEvent('error')} onHttpError={() => onEvent('error')}
    onContentProcessDidTerminate={() => onEvent('error')}
    onRenderProcessGone={() => onEvent('error')}
    onMessage={event => {
      try {
        const data = JSON.parse(event.nativeEvent.data);
        if (!data.hajarMap) return;
        if (data.type === 'attribution') {
          // Open only the fixed licence URL, never an arbitrary message URL.
          void Linking.openURL(MAP_COPYRIGHT_URL).catch(() => {
            Alert.alert('تعذر فتح الترخيص', `يمكنك الاطلاع عليه عبر ${MAP_COPYRIGHT_URL}`);
          });
          return;
        }
        if (data.type === 'init') setInitialized(true);
        onEvent(data.type, data.id);
      } catch { onEvent('error'); }
    }}
  />;
}
