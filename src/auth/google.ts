// Minimal loader + types for Google Identity Services (the "Sign in with Google" button).

interface GsiButtonOptions {
  theme?: "outline" | "filled_blue" | "filled_black";
  size?: "small" | "medium" | "large";
  type?: "standard" | "icon";
  shape?: "rectangular" | "pill" | "circle" | "square";
  text?: "signin_with" | "signin" | "continue_with";
  width?: number;
}
interface GoogleId {
  initialize(opts: { client_id: string; callback: (r: { credential: string }) => void; use_fedcm_for_button?: boolean }): void;
  renderButton(el: HTMLElement, opts: GsiButtonOptions): void;
  disableAutoSelect(): void;
}
declare global {
  interface Window {
    google?: { accounts: { id: GoogleId } };
  }
}

let loading: Promise<GoogleId> | null = null;
let initializedFor: string | null = null;
let onCredential: (credential: string) => void = () => {};

function load(): Promise<GoogleId> {
  loading ??= new Promise<GoogleId>((resolve, reject) => {
    if (window.google?.accounts?.id) return resolve(window.google.accounts.id);
    const s = document.createElement("script");
    s.src = "https://accounts.google.com/gsi/client";
    s.async = true;
    s.onload = () => (window.google ? resolve(window.google.accounts.id) : reject(new Error("Google sign-in failed to load")));
    s.onerror = () => {
      loading = null;
      reject(new Error("Couldn't reach Google sign-in. An ad blocker, perhaps?"));
    };
    document.head.appendChild(s);
  });
  return loading;
}

/** Load GIS once and route every credential to the latest handler. */
export async function getGoogleId(clientId: string, handler: (credential: string) => void): Promise<GoogleId> {
  onCredential = handler;
  const id = await load();
  if (initializedFor !== clientId) {
    id.initialize({ client_id: clientId, callback: (r) => onCredential(r.credential), use_fedcm_for_button: true });
    initializedFor = clientId;
  }
  return id;
}

export function forgetGoogleAutoSelect() {
  window.google?.accounts.id.disableAutoSelect();
}
