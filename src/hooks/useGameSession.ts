import { useCallback, useEffect, useRef, useState } from 'react';

const DEVICE_KEY = 'dd_device_id';
const LOCAL_SESSION_PREFIX = 'dd_session_';

const HAS_SUPABASE_CONFIG = Boolean(
  import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
);

async function getSupabaseClient() {
  const { supabase } = await import('@/integrations/supabase/client');
  return supabase;
}

export function getDeviceId(): string {
  let id = localStorage.getItem(DEVICE_KEY);
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem(DEVICE_KEY, id);
  }
  return id;
}

type StateKey = 'card_state' | 'dice_state' | 'wheel_state';

/**
 * Persists a game state object to Lovable Cloud (Supabase), keyed by a random device id.
 * Falls back to localStorage when Supabase env vars are not configured.
 * The stored state is only cleared when clear() is called (the "เริ่มใหม่" button).
 */
export function useGameSession<T extends object>(key: StateKey) {
  const [loaded, setLoaded] = useState(false);
  const [initial, setInitial] = useState<T | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        if (!HAS_SUPABASE_CONFIG) {
          const stored = localStorage.getItem(`${LOCAL_SESSION_PREFIX}${key}`);
          if (stored) {
            const raw = JSON.parse(stored);
            if (active && raw && typeof raw === 'object' && Object.keys(raw).length > 0) {
              setInitial(raw as T);
            }
          }
          return;
        }

        const supabase = await getSupabaseClient();
        const { data } = await supabase
          .from('game_sessions')
          .select(key)
          .eq('device_id', getDeviceId())
          .maybeSingle();
        if (!active) return;
        const raw = (data as Record<string, unknown> | null)?.[key];
        if (raw && typeof raw === 'object' && Object.keys(raw).length > 0) {
          setInitial(raw as T);
        }
      } catch {
        // offline / no saved state — start fresh
      } finally {
        if (active) setLoaded(true);
      }
    })();
    return () => {
      active = false;
    };
  }, [key]);

  const save = useCallback(
    (state: T) => {
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => {
        if (!HAS_SUPABASE_CONFIG) {
          try {
            localStorage.setItem(`${LOCAL_SESSION_PREFIX}${key}`, JSON.stringify(state));
          } catch {
            // ignore storage quota errors
          }
          return;
        }

        getSupabaseClient()
          .then((supabase) =>
            supabase
              .from('game_sessions')
              .upsert(
                { device_id: getDeviceId(), [key]: state } as never,
                { onConflict: 'device_id' },
              ),
          )
          .catch(() => undefined);
      }, 400);
    },
    [key],
  );

  const clear = useCallback(async () => {
    if (timer.current) clearTimeout(timer.current);
    if (!HAS_SUPABASE_CONFIG) {
      try {
        localStorage.removeItem(`${LOCAL_SESSION_PREFIX}${key}`);
      } catch {
        // ignore storage errors
      }
      return;
    }

    const supabase = await getSupabaseClient();
    await supabase
      .from('game_sessions')
      .upsert({ device_id: getDeviceId(), [key]: {} } as never, { onConflict: 'device_id' });
  }, [key]);

  return { loaded, initial, save, clear };
}
