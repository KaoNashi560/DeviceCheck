import { useCallback, useEffect, useState } from 'react';
import type { MediaDeviceOption } from '../types/diagnostics';

export interface GroupedDevices {
  cameras: MediaDeviceOption[];
  microphones: MediaDeviceOption[];
  speakers: MediaDeviceOption[];
}

const EMPTY_DEVICES: GroupedDevices = {
  cameras: [],
  microphones: [],
  speakers: [],
};

export function useMediaDevices(onDeviceChange?: (devices: GroupedDevices) => void) {
  const [devices, setDevices] = useState<GroupedDevices>(EMPTY_DEVICES);
  const [enumerationSupported, setEnumerationSupported] = useState<boolean>(
    () => typeof navigator !== 'undefined' && Boolean(navigator.mediaDevices?.enumerateDevices),
  );

  const refreshDevices = useCallback(async (): Promise<GroupedDevices> => {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.enumerateDevices) {
      setEnumerationSupported(false);
      return EMPTY_DEVICES;
    }

    setEnumerationSupported(true);
    try {
      const raw = await navigator.mediaDevices.enumerateDevices();
      let camIndex = 0;
      let micIndex = 0;
      let spkIndex = 0;

      const cameras: MediaDeviceOption[] = [];
      const microphones: MediaDeviceOption[] = [];
      const speakers: MediaDeviceOption[] = [];

      for (const item of raw) {
        if (item.kind === 'videoinput') {
          camIndex += 1;
          const cleanLabel = item.label.trim();
          cameras.push({
            deviceId: item.deviceId,
            kind: 'videoinput',
            label: cleanLabel || `Camera ${camIndex}`,
            isGenericLabel: !cleanLabel,
          });
        } else if (item.kind === 'audioinput') {
          micIndex += 1;
          const cleanLabel = item.label.trim();
          microphones.push({
            deviceId: item.deviceId,
            kind: 'audioinput',
            label: cleanLabel || `Microphone ${micIndex}`,
            isGenericLabel: !cleanLabel,
          });
        } else if (item.kind === 'audiooutput') {
          spkIndex += 1;
          const cleanLabel = item.label.trim();
          speakers.push({
            deviceId: item.deviceId,
            kind: 'audiooutput',
            label: cleanLabel || `Audio Output ${spkIndex}`,
            isGenericLabel: !cleanLabel,
          });
        }
      }

      const grouped = { cameras, microphones, speakers };
      setDevices(grouped);
      return grouped;
    } catch {
      return EMPTY_DEVICES;
    }
  }, []);

  useEffect(() => {
    void refreshDevices();

    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.addEventListener) {
      return;
    }

    const handleDeviceChange = async () => {
      const updated = await refreshDevices();
      onDeviceChange?.(updated);
    };

    navigator.mediaDevices.addEventListener('devicechange', handleDeviceChange);
    return () => {
      navigator.mediaDevices.removeEventListener('devicechange', handleDeviceChange);
    };
  }, [refreshDevices, onDeviceChange]);

  return { devices, enumerationSupported, refreshDevices };
}
