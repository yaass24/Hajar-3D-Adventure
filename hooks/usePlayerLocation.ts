import { useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import * as Location from 'expo-location';
import { PlayerLocation } from '@/constants/geography';

export type LocationStatus = 'idle' | 'loading' | 'ready' | 'denied' | 'disabled' | 'timeout' | 'error';
export function usePlayerLocation() {
  const [, requestPermission] = Location.useForegroundPermissions();
  const [player, setPlayer] = useState<PlayerLocation | null>(null);
  const [status, setStatus] = useState<LocationStatus>('idle');
  const [blocked, setBlocked] = useState(false);
  const active = useRef(true);
  const busy = useRef(false);
  useEffect(() => { active.current = true; return () => { active.current = false; }; }, []);
  const locate = async () => {
    if (busy.current) return;
    busy.current = true;
    setStatus('loading');
    // Do not keep displaying an old fix after permission revocation or GPS failure.
    setPlayer(null);
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      let result: PlayerLocation;
      if (Platform.OS === 'web') {
        if (!navigator.geolocation) throw new Error('unavailable');
        result = await new Promise<PlayerLocation>((resolve, reject) => navigator.geolocation.getCurrentPosition(
          fix => resolve({ latitude: fix.coords.latitude, longitude: fix.coords.longitude, accuracy: fix.coords.accuracy, timestamp: fix.timestamp }),
          reject, { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 },
        ));
      } else {
        const currentPermission = await Location.getForegroundPermissionsAsync();
        const access = currentPermission.granted ? currentPermission : await requestPermission();
        if (!access.granted) {
          if (active.current) { setStatus('denied'); setBlocked(!access.canAskAgain); }
          return;
        }
        if (!await Location.hasServicesEnabledAsync()) {
          if (active.current) setStatus('disabled');
          return;
        }
        const fix = await Promise.race([
          Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High }),
          new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error('timeout')), 18000); }),
        ]);
        result = { latitude: fix.coords.latitude, longitude: fix.coords.longitude, accuracy: fix.coords.accuracy, timestamp: fix.timestamp };
      }
      if (!Number.isFinite(result.latitude) || !Number.isFinite(result.longitude) || Math.abs(result.latitude) > 90 || Math.abs(result.longitude) > 180) throw new Error('invalid');
      if (active.current) { setPlayer(result); setStatus('ready'); setBlocked(false); }
    } catch (error) {
      const e = error as { code?: number; message?: string };
      if (active.current) {
        setStatus(e.code === 1 ? 'denied' : e.code === 2 ? 'disabled' : e.code === 3 || e.message === 'timeout' ? 'timeout' : 'error');
      }
    } finally {
      if (timer) clearTimeout(timer);
      busy.current = false;
    }
  };
  return { player, status, blocked, locate };
}
