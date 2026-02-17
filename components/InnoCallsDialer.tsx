import React, { useEffect, useRef, useState } from 'react';
import { useStore } from '../store';

type InnoCallsEventName =
  | 'callRinging'
  | 'callStarted'
  | 'callMissed'
  | 'callRejected'
  | 'callEnded'
  | 'held'
  | 'released'
  | 'muted'
  | 'unmuted'
  | 'callAnswered'
  | 'callFailed';

type InnoCallsRTCOptions = {
  apiKey: string;
  extension: string;
  webrtcSecret: string;
  config?: {
    baseColor?: string;
  };
  terminateOnRefresh?: boolean;
};

type InnoCallsRTCInstance = {
  mount: (selector: string) => void;
  unmount?: () => void;
  destroy?: () => void;
  on?: (event: InnoCallsEventName, handler: (payload?: unknown) => void) => void;
  off?: (event: InnoCallsEventName, handler: (payload?: unknown) => void) => void;
  showWebrtc?: () => void;
  hideWebrtc?: () => void;
  toggleWebrtc?: () => void;
  startCall?: (number: string) => void;
  hangup?: () => void;
  fillNumber?: (number: string) => void;
};

type InnoCallsRTCConstructor = new (options: InnoCallsRTCOptions) => InnoCallsRTCInstance;

declare global {
  interface Window {
    InnocallsRTC?: InnoCallsRTCConstructor;
  }
}

const INNOCALLS_VERSION = String(import.meta.env.VITE_INNOCALLS_SDK_VERSION || 'v1')
  .trim()
  .toLowerCase();
const INNOCALLS_BASE_URL =
  INNOCALLS_VERSION === 'v2'
    ? 'https://innocalls-statics.s3.ap-south-1.amazonaws.com/webrtc/v2'
    : 'https://innocalls-statics.s3.ap-south-1.amazonaws.com/webrtc';
const INNOCALLS_SCRIPT_URL = `${INNOCALLS_BASE_URL}/webrtc.js`;
const INNOCALLS_CSS_URL = `${INNOCALLS_BASE_URL}/style.css`;
const INNOCALLS_SCRIPT_ID = 'innocalls-script';
const INNOCALLS_CSS_ID = 'innocalls-style';
const INNOCALLS_ROOT_ID = 'innocalls-root';
const LIBRARY_WAIT_TIMEOUT_MS = 10_000;
const LIBRARY_POLL_INTERVAL_MS = 200;
const INNOCALLS_PENDING_CALL_KEY = 'innocalls:pending-call-number';
const INNOCALLS_REQUEST_CALL_EVENT = 'innocalls:requestCall';
const INNOCALLS_PENDING_OPEN_KEY = 'innocalls:pending-open';

let innocallsScriptLoadPromise: Promise<void> | null = null;

type InnoCallsEventHandler = {
  event: InnoCallsEventName;
  handler: (payload?: unknown) => void;
};

const normalizePhoneNumber = (value: string): string => value.replace(/\D/g, '');

const setPendingCallNumber = (phoneNumber: string) => {
  try {
    const sanitized = normalizePhoneNumber(phoneNumber);
    if (!sanitized) return;
    window.sessionStorage.setItem(INNOCALLS_PENDING_CALL_KEY, sanitized);
  } catch {
    // ignore storage errors
  }
};

const getPendingCallNumber = (): string => {
  try {
    return normalizePhoneNumber(window.sessionStorage.getItem(INNOCALLS_PENDING_CALL_KEY) || '');
  } catch {
    return '';
  }
};

const clearPendingCallNumber = () => {
  try {
    window.sessionStorage.removeItem(INNOCALLS_PENDING_CALL_KEY);
  } catch {
    // ignore storage errors
  }
};

const startCallWithInstance = (
  instance: InnoCallsRTCInstance | null,
  phoneNumber: string,
  setIsDialerVisible: React.Dispatch<React.SetStateAction<boolean>>
): boolean => {
  const sanitized = normalizePhoneNumber(phoneNumber);
  if (!instance || !sanitized || typeof instance.startCall !== 'function') {
    return false;
  }

  try {
    instance.showWebrtc?.();
    instance.fillNumber?.(sanitized);
    instance.startCall(sanitized);
    setIsDialerVisible(true);
    return true;
  } catch (error) {
    console.error('[InnoCalls] Failed to start call:', error);
    return false;
  }
};

const registerDialerEvents = (instance: InnoCallsRTCInstance): InnoCallsEventHandler[] => {
  if (typeof instance.on !== 'function') return [];

  const events: InnoCallsEventName[] = [
    'callRinging',
    'callStarted',
    'callMissed',
    'callRejected',
    'callEnded',
    'held',
    'released',
    'muted',
    'unmuted',
    'callAnswered',
    'callFailed',
  ];

  const handlers = events.map((event) => ({
    event,
    handler: (payload?: unknown) => {
      if (event === 'callStarted' && typeof payload === 'string') {
        window.dispatchEvent(
          new CustomEvent('innocalls:callStarted', {
            detail: { callId: payload },
          })
        );
      }

      if (!import.meta.env.DEV) return;
      if (event === 'callStarted' && typeof payload === 'string') {
        console.info('[InnoCalls] callStarted', { callId: payload });
        return;
      }
      if (payload !== undefined) {
        console.info(`[InnoCalls] ${event}`, payload);
      } else {
        console.info(`[InnoCalls] ${event}`);
      }
    },
  }));

  handlers.forEach(({ event, handler }) => {
    try {
      instance.on?.(event, handler);
    } catch (error) {
      console.error(`Failed to bind InnoCalls event "${event}":`, error);
    }
  });

  return handlers;
};

const unregisterDialerEvents = (
  instance: InnoCallsRTCInstance | null,
  handlers: InnoCallsEventHandler[]
) => {
  if (!instance || handlers.length === 0 || typeof instance.off !== 'function') return;

  handlers.forEach(({ event, handler }) => {
    try {
      instance.off?.(event, handler);
    } catch (error) {
      console.error(`Failed to unbind InnoCalls event "${event}":`, error);
    }
  });
};

const ensureInnocallsStylesheet = () => {
  if (document.getElementById(INNOCALLS_CSS_ID)) return;

  const link = document.createElement('link');
  link.id = INNOCALLS_CSS_ID;
  link.rel = 'stylesheet';
  link.href = INNOCALLS_CSS_URL;
  document.head.appendChild(link);
};

const ensureInnocallsScript = (): Promise<void> => {
  if (window.InnocallsRTC) {
    return Promise.resolve();
  }

  if (innocallsScriptLoadPromise) {
    return innocallsScriptLoadPromise;
  }

  innocallsScriptLoadPromise = new Promise<void>((resolve, reject) => {
    const existingScript = document.getElementById(INNOCALLS_SCRIPT_ID) as HTMLScriptElement | null;

    const handleLoad = () => resolve();
    const handleError = () => reject(new Error('Failed to load InnoCalls script.'));

    if (existingScript) {
      if (existingScript.dataset.loaded === 'true' || window.InnocallsRTC) {
        resolve();
        return;
      }

      existingScript.addEventListener('load', handleLoad, { once: true });
      existingScript.addEventListener('error', handleError, { once: true });
      return;
    }

    const script = document.createElement('script');
    script.id = INNOCALLS_SCRIPT_ID;
    script.src = INNOCALLS_SCRIPT_URL;
    script.type = 'module';
    script.async = true;
    script.addEventListener('load', () => {
      script.dataset.loaded = 'true';
      handleLoad();
    });
    script.addEventListener('error', handleError, { once: true });
    document.body.appendChild(script);
  }).catch((error) => {
    innocallsScriptLoadPromise = null;
    throw error;
  });

  return innocallsScriptLoadPromise;
};

const waitForInnocallsRTC = (): Promise<InnoCallsRTCConstructor> =>
  new Promise((resolve, reject) => {
    const startedAt = Date.now();
    const timer = window.setInterval(() => {
      if (window.InnocallsRTC) {
        window.clearInterval(timer);
        resolve(window.InnocallsRTC);
        return;
      }

      if (Date.now() - startedAt > LIBRARY_WAIT_TIMEOUT_MS) {
        window.clearInterval(timer);
        reject(new Error('InnoCalls script loaded but window.InnocallsRTC is unavailable.'));
      }
    }, LIBRARY_POLL_INTERVAL_MS);
  });

const destroyInnoCallsInstance = (instance: InnoCallsRTCInstance | null) => {
  if (!instance) return;

  try {
    if (typeof instance.destroy === 'function') {
      instance.destroy();
    } else if (typeof instance.unmount === 'function') {
      instance.unmount();
    }
  } catch (error) {
    console.error('Failed to clean up InnoCalls instance:', error);
  } finally {
    const root = document.getElementById(INNOCALLS_ROOT_ID);
    root?.replaceChildren();
  }
};

interface InnoCallsDialerProps {
  inlineInBottomNav?: boolean;
}

const InnoCallsDialer: React.FC<InnoCallsDialerProps> = ({ inlineInBottomNav = false }) => {
  const { isAuthenticated, innocallsExtension, innocallsSecret } = useStore((state) => state.user);
  const [assetsReady, setAssetsReady] = useState(false);
  const [isDialerVisible, setIsDialerVisible] = useState(false);
  const dialerInstanceRef = useRef<InnoCallsRTCInstance | null>(null);
  const eventHandlersRef = useRef<InnoCallsEventHandler[]>([]);
  const mountKeyRef = useRef<string>('');
  const hasWarnedMissingApiKeyRef = useRef(false);

  const setDialerApi = (instance: InnoCallsRTCInstance | null) => {
    if (!instance) {
      window.InnoCallsDialerAPI = null;
      return;
    }

    window.InnoCallsDialerAPI = {
      startCall: (phoneNumber: string) => {
        const started = startCallWithInstance(instance, phoneNumber, setIsDialerVisible);
        if (!started) {
          setPendingCallNumber(phoneNumber);
        }
      },
      fillNumber: (phoneNumber: string) => {
        const sanitized = normalizePhoneNumber(phoneNumber);
        if (!sanitized) return;
        instance.fillNumber?.(sanitized);
      },
      showWebrtc: () => {
        instance.showWebrtc?.();
        setIsDialerVisible(true);
      },
      hideWebrtc: () => {
        instance.hideWebrtc?.();
        setIsDialerVisible(false);
      },
      toggleWebrtc: () => {
        instance.toggleWebrtc?.();
        setIsDialerVisible((visible) => !visible);
      },
      hangup: () => {
        instance.hangup?.();
      },
    };

    try {
      if (window.sessionStorage.getItem(INNOCALLS_PENDING_OPEN_KEY)) {
        window.sessionStorage.removeItem(INNOCALLS_PENDING_OPEN_KEY);
        instance.showWebrtc?.();
        setIsDialerVisible(true);
      }
    } catch {
      // ignore storage errors
    }
  };

  useEffect(() => {
    if (!isAuthenticated || !innocallsExtension || !innocallsSecret) {
      if (isAuthenticated) {
        console.warn('[InnoCalls] 🔴 Missing credentials:', { innocallsExtension, innocallsSecret });
      }
      setDialerApi(null);
      setAssetsReady(false);
      return;
    }

    console.info('[InnoCalls] 📥 Loading assets for extension:', innocallsExtension);
    let cancelled = false;

    ensureInnocallsStylesheet();
    void ensureInnocallsScript()
      .then(() => {
        if (!cancelled) {
          console.info('[InnoCalls] ✅ Assets loaded, ready to mount');
          setAssetsReady(true);
        }
      })
      .catch((error) => {
        console.error('[InnoCalls] ❌ Failed to load assets:', error);
      });

    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, innocallsExtension, innocallsSecret]);

  useEffect(() => {
    if (!isAuthenticated || !innocallsExtension || !innocallsSecret) {
      mountKeyRef.current = '';
      unregisterDialerEvents(dialerInstanceRef.current, eventHandlersRef.current);
      eventHandlersRef.current = [];
      destroyInnoCallsInstance(dialerInstanceRef.current);
      dialerInstanceRef.current = null;
      setDialerApi(null);
      return;
    }

    const apiKey = String(import.meta.env.VITE_INNOCALLS_API_KEY || '').trim();
    if (!apiKey || !assetsReady) {
      if (!apiKey && !hasWarnedMissingApiKeyRef.current) {
        console.warn('[InnoCalls] 🔴 VITE_INNOCALLS_API_KEY is missing. Dialer is disabled.');
        hasWarnedMissingApiKeyRef.current = true;
      }
      if (!assetsReady) {
        console.info('[InnoCalls] ⏳ Waiting for assets to load...');
      }
      if (!apiKey) {
        setDialerApi(null);
      }
      return;
    }
    hasWarnedMissingApiKeyRef.current = false;

    let cancelled = false;

    const initialize = async () => {
      try {
        console.info('[InnoCalls] 🔄 Initializing with extension:', innocallsExtension);
        const InnocallsRTC = await waitForInnocallsRTC();
        if (cancelled) return;

        const mountKey = `${apiKey}:${innocallsExtension}:${innocallsSecret}`;
        if (dialerInstanceRef.current && mountKeyRef.current === mountKey) {
          console.info('[InnoCalls] ✅ Already mounted with same credentials');
          setDialerApi(dialerInstanceRef.current);
          const pendingNumber = getPendingCallNumber();
          if (
            pendingNumber &&
            startCallWithInstance(dialerInstanceRef.current, pendingNumber, setIsDialerVisible)
          ) {
            clearPendingCallNumber();
          }
          return;
        }

        unregisterDialerEvents(dialerInstanceRef.current, eventHandlersRef.current);
        eventHandlersRef.current = [];
        destroyInnoCallsInstance(dialerInstanceRef.current);
        setDialerApi(null);

        console.info('[InnoCalls] 📱 Creating new InnocallsRTC instance...');
        const instance = new InnocallsRTC({
          apiKey,
          extension: innocallsExtension,
          webrtcSecret: innocallsSecret,
          config: {
            baseColor: '#6366f1',
          },
          terminateOnRefresh: true,
        });

        eventHandlersRef.current = registerDialerEvents(instance);
        instance.mount(`#${INNOCALLS_ROOT_ID}`);
        dialerInstanceRef.current = instance;
        mountKeyRef.current = mountKey;
        setDialerApi(instance);
        const pendingNumber = getPendingCallNumber();
        if (pendingNumber && startCallWithInstance(instance, pendingNumber, setIsDialerVisible)) {
          clearPendingCallNumber();
        }
        console.info('[InnoCalls] ✅ Mounted successfully on #' + INNOCALLS_ROOT_ID);
      } catch (error) {
        console.error('[InnoCalls] ❌ Failed to initialize:', error);
      }
    };

    void initialize();

    return () => {
      cancelled = true;
    };
  }, [assetsReady, isAuthenticated, innocallsExtension, innocallsSecret]);

  useEffect(
    () => () => {
      mountKeyRef.current = '';
      unregisterDialerEvents(dialerInstanceRef.current, eventHandlersRef.current);
      eventHandlersRef.current = [];
      destroyInnoCallsInstance(dialerInstanceRef.current);
      dialerInstanceRef.current = null;
      setDialerApi(null);
    },
    []
  );

  useEffect(() => {
    const handleRequestCall = (event: Event) => {
      const customEvent = event as CustomEvent<{ phoneNumber?: string }>;
      const requestedNumber = normalizePhoneNumber(customEvent.detail?.phoneNumber || '');
      if (!requestedNumber) return;

      const started = startCallWithInstance(
        dialerInstanceRef.current,
        requestedNumber,
        setIsDialerVisible
      );
      if (started) {
        clearPendingCallNumber();
        return;
      }

      setPendingCallNumber(requestedNumber);
    };

    window.addEventListener(INNOCALLS_REQUEST_CALL_EVENT, handleRequestCall);
    return () => {
      window.removeEventListener(INNOCALLS_REQUEST_CALL_EVENT, handleRequestCall);
    };
  }, []);

  if (!isAuthenticated || !innocallsExtension || !innocallsSecret) {
    return null;
  }

  const mountPointPositionClass = inlineInBottomNav
    ? isDialerVisible
      ? 'right-4 bottom-28 opacity-100 pointer-events-auto'
      : 'right-4 bottom-32 opacity-100 pointer-events-none'
    : isDialerVisible
      ? 'right-4 bottom-28 opacity-100 pointer-events-auto'
      : 'right-4 bottom-32 opacity-100 pointer-events-none md:opacity-100 md:pointer-events-auto';

  return (
    <div
      id={INNOCALLS_ROOT_ID}
      className={`fixed md:fixed md:right-4 md:bottom-8 z-[110] md:z-40 transition-all duration-300 ${mountPointPositionClass}`}
      style={{ paddingBottom: 'max(0px, env(safe-area-inset-bottom))' }}
    />
  );
};

declare global {
  interface Window {
    InnoCallsDialerAPI?: {
      startCall: (phoneNumber: string) => void;
      fillNumber: (phoneNumber: string) => void;
      showWebrtc: () => void;
      hideWebrtc: () => void;
      toggleWebrtc: () => void;
      hangup: () => void;
    } | null;
  }
}

export default InnoCallsDialer;
