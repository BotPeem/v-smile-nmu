import liff from '@line/liff';

export interface LiffContextState {
  ready: boolean;
  isInLineClient: boolean;
  isLoggedIn: boolean;
  lineUserId: string | null;
  displayName: string | null;
  pictureUrl: string | null;
  isFriend: boolean | null;
  error?: string | null;
}

const DEFAULT_LIFF_ID = '2012858878-lC2glvF8';

let initPromise: Promise<LiffContextState> | null = null;

export function getLiffId(): string {
  return (
    (import.meta.env.VITE_LINE_LIFF_ID as string | undefined)?.trim() ||
    DEFAULT_LIFF_ID
  );
}

export function getLiffAppUrl(query = ''): string {
  const base = `https://liff.line.me/${getLiffId()}`;
  if (!query) return base;
  return query.startsWith('?') ? `${base}${query}` : `${base}?${query}`;
}

/**
 * Safely initializes LINE LIFF SDK once per page session.
 * Captures lineUserId automatically inside LINE or after LIFF login.
 */
export function initLineLiff(): Promise<LiffContextState> {
  if (initPromise) return initPromise;

  const liffId = getLiffId();

  initPromise = (async (): Promise<LiffContextState> => {
    if (typeof window === 'undefined' || !liffId) {
      return {
        ready: true,
        isInLineClient: false,
        isLoggedIn: false,
        lineUserId: null,
        displayName: null,
        pictureUrl: null,
        isFriend: null,
        error: null,
      };
    }

    try {
      await liff.init({ liffId });
      const isInLineClient = liff.isInClient();
      const isLoggedIn = liff.isLoggedIn();

      let lineUserId: string | null = null;
      let displayName: string | null = null;
      let pictureUrl: string | null = null;
      let isFriend: boolean | null = null;
      let profileError: string | null = null;

      if (isLoggedIn) {
        try {
          const profile = await liff.getProfile();
          lineUserId = profile.userId || null;
          displayName = profile.displayName || null;
          pictureUrl = profile.pictureUrl || null;
        } catch (err) {
          profileError =
            err instanceof Error
              ? `ดึงข้อมูลโปรไฟล์ LINE ไม่สำเร็จ (${err.message}) — ตรวจ Scopes: profile ใน LIFF`
              : 'ดึงข้อมูลโปรไฟล์ LINE ไม่สำเร็จ';
        }

        try {
          const friendship = await liff.getFriendship();
          isFriend = Boolean(friendship.friendFlag);
        } catch {
          isFriend = null;
        }
      }

      return {
        ready: true,
        isInLineClient,
        isLoggedIn,
        lineUserId,
        displayName,
        pictureUrl,
        isFriend,
        error: profileError,
      };
    } catch (err) {
      return {
        ready: true,
        isInLineClient: false,
        isLoggedIn: false,
        lineUserId: null,
        displayName: null,
        pictureUrl: null,
        isFriend: null,
        error: err instanceof Error ? err.message : null,
      };
    }
  })();

  return initPromise;
}

export function triggerLiffLogin(): void {
  try {
    if (liff.id && !liff.isLoggedIn()) {
      liff.login({ redirectUri: window.location.href });
      return;
    }
  } catch {
    // Fallback to opening the LIFF deep link directly
  }
  window.location.href = getLiffAppUrl('?tab=booking');
}
