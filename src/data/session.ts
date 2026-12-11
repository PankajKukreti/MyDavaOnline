// Who is using the app right now.
import { signIn } from './firebase';

const w = window as any;
/** True when not signed in (demo, or "Start without sign-in"): data stays on this phone. */
export const isLocal = () => !!w.__LOCAL__;
export const isDemo = () => !!w.__DEMO__;
/** Sign in from anywhere. In the demo it opens the real app first. */
export function goSignIn(): Promise<unknown> {
  if (w.__MODE__ === 'app') return signIn();
  location.href = '/app/';
  return Promise.resolve();
}
export const HELP_FORM = 'https://docs.google.com/forms/d/e/1FAIpQLSdB0bL7idBo5jEnumB6RQzQyG17g8YJCfg775MS0XWXm-tWvw/viewform';
/** Put the hosted PDF guide link here when ready. Empty = in-app guide. */
export const GUIDE_PDF_URL = '';
export const TERMS_URL = '/about/terms.html';
export const PRIVACY_URL = '/about/privacy.html';
