import React, { useEffect, useRef, useState } from 'react';
import { GeographicMapProps, MAP_DOCUMENT } from './document';

export default function GeographicMap({ value, onEvent }: GeographicMapProps) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [initialized, setInitialized] = useState(false);
  useEffect(() => {
    const receive = (event: MessageEvent) => {
      if (event.source !== frame.current?.contentWindow) return;
      try {
        const data = JSON.parse(event.data);
        if (!data.hajarMap) return;
        if (data.type === 'init') setInitialized(true);
        onEvent(data.type, data.id);
      } catch { /* Ignore unrelated frame messages. */ }
    };
    window.addEventListener('message', receive);
    return () => window.removeEventListener('message', receive);
  }, [onEvent]);
  useEffect(() => {
    if (initialized) frame.current?.contentWindow?.postMessage(JSON.stringify({ type: 'view', value }), '*');
  }, [value, initialized]);
  return <iframe ref={frame} title="خريطة معالم الأحساء" srcDoc={MAP_DOCUMENT}
    sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox" allow="geolocation 'none'; camera 'none'; microphone 'none'"
    referrerPolicy="strict-origin-when-cross-origin"
    style={{ border: 0, width: '100%', height: '100%' }} />;
}
