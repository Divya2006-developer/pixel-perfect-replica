import { useEffect } from "react";

/** Starts offline support in the published app only. See src/lib/pwa-register.ts for the guards. */
export function PwaRegistrar() {
  useEffect(() => {
    void import("@/lib/pwa-register").then((m) => m.registerAppServiceWorker());
  }, []);
  return null;
}
