import { login } from "../api/auth";
import { useAuth } from "../context/AuthContext";

// Public demo account (FIN-114). Seeded, pre-verified, and pre-loaded with
// Plaid Sandbox data so visitors can explore without signing up.
const DEMO_EMAIL = "demo@finapse.com";
const DEMO_PASSWORD = "demo1234";

/** Returns a function that signs in to the shared demo account. */
export function useDemoLogin() {
  const { login: setSession } = useAuth();

  return async () => {
    try {
      const { user } = await login(DEMO_EMAIL, DEMO_PASSWORD);
      setSession(user);
    } catch {
      throw new Error("The demo isn't available right now. Try again shortly.");
    }
  };
}
