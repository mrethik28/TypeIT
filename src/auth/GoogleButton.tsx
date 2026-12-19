import { useEffect, useRef, useState } from "react";
import { useTheme } from "../theme";
import { useAuth } from "./AuthContext";
import { getGoogleId } from "./google";

/** Google's own "Sign in with Google" button, rendered by their script. */
/** `icon` renders just the round "G" button, for the top bar. */
export function GoogleButton({ size = "medium", icon = false }: { size?: "medium" | "large"; icon?: boolean }) {
  const { clientId, signIn } = useAuth();
  const { theme } = useTheme();
  const ref = useRef<HTMLDivElement>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!clientId || !ref.current) return;
    let cancelled = false;
    const el = ref.current;
    getGoogleId(clientId, (credential) => {
      setError(null);
      signIn(credential).catch((e: Error) => setError(e.message));
    })
      .then((id) => {
        if (cancelled) return;
        el.replaceChildren();
        const look = theme === "dark" ? "filled_black" : "outline";
        id.renderButton(
          el,
          icon
            ? { type: "icon", theme: look, size, shape: "circle" }
            : { theme: look, size, shape: "pill", text: "signin_with" },
        );
      })
      .catch((e: Error) => !cancelled && setError(e.message));
    return () => {
      cancelled = true;
    };
  }, [clientId, signIn, theme, size, icon]);

  if (!clientId) return null;
  return (
    <span className="google-button" title={icon ? "Sign in with Google" : undefined}>
      <span ref={ref} />
      {error && <span className="error small" role="alert">{error}</span>}
    </span>
  );
}
