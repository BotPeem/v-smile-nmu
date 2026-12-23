import liff from '@line/liff';

export interface LiffContextState {
  ready: boolean;
  isInLineClient: boolean;
  isLoggedIn: boolean;
  lineUserId: string | null;
  displayName: string | null;
  pictureUrl: string | null;
  isFriend: boolean | null;
}

const DEFAULT_LIFF_ID = '2012858878-lC2glvF8';

let initPromise: Promise<LiffContextState> | null = null;

/**
 * Safely initializes LINE LIFF SDK once per page session.
 * Never throws or blocks normal web browser users outside LINE.
 */
export function initLineLiff(): Promise<LiffContextState> {
  if (initPromise) return initPromise;

  const liffId =
    (import.meta.env.VITE_LINE_LIFF_ID as string | undefined)?.trim() ||
    DEFAULT_LIFF_ID;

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

      if (isLoggedIn) {
        try {
          const profile = await liff.getProfile();
          lineUserId = profile.userId || null;
          displayName = profile.displayName || null;
          pictureUrl = profile.pictureUrl || null;
        } catch {
          // Profile scope unavailable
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
      };
    } catch {
      // Outside LINE / localhost without HTTPS LIFF domain — degrade silently
      return {
        ready: true,
        isInLineClient: false,
        isLoggedIn: false,
        lineUserId: null,
        displayName: null,
        pictureUrl: null,
        isFriend: null,
      };
    }
  })();

  return initPromise;
}

export function triggerLiffLogin(): void {
  try {
    if (!liff.isLoggedIn()) {
      liff.login({ redirectUri: window.location.href });
    }
  } catch {
    // ignore outside LIFF
  }
}
