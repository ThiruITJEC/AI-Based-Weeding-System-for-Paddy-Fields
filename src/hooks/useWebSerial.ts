import { useState, useEffect } from 'react';

export const useWebSerial = () => {
  const [port, setPort] = useState<any>(null);
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const connect = async () => {
    if (!('serial' in navigator)) {
      setError('Web Serial API is not supported in this browser. Please use Chrome or Edge.');
      return;
    }

    try {
      // @ts-ignore - Web Serial API might not be in types
      const selectedPort = await navigator.serial.requestPort();
      await selectedPort.open({ baudRate: 115200 });
      setPort(selectedPort);
      setConnected(true);
      setError(null);
    } catch (err: any) {
      console.error('Serial connection failed:', err);
      if (err.name === 'SecurityError') {
        setError('Permission denied. Try opening the app in a new tab (button in top right) to allow Serial access.');
      } else {
        setError(`Connection failed: ${err.message || 'Unknown error'}`);
      }
    }
  };

  const disconnect = async () => {
    if (port) {
      await port.close();
      setPort(null);
      setConnected(false);
    }
  };

  const sendData = async (data: any) => {
    if (!port || !port.writable) return;

    const writer = port.writable.getWriter();
    const encoder = new TextEncoder();
    const msg = JSON.stringify(data) + '\n';
    await writer.write(encoder.encode(msg));
    writer.releaseLock();
  };

  return { connected, connect, disconnect, sendData, error };
};
