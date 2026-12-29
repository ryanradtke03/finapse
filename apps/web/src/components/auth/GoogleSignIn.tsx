import { googleAuthUrl } from "../../api/auth";
import googleLogo from "../../assets/google.svg";
import { buttonStyles } from "../ui/buttonStyles";

/** "or" divider and the Google button, shared by login and signup. */
export function GoogleSignIn() {
  return (
    <>
      <div className="flex items-center gap-3.5 text-sm text-muted">
        <span className="h-px flex-1 bg-line" />
        or
        <span className="h-px flex-1 bg-line" />
      </div>
      {/* Leaves the app for the API's OAuth redirect, so not a router link. */}
      <a href={googleAuthUrl} className={buttonStyles("secondary")}>
        <img src={googleLogo} alt="" className="size-4" />
        Continue with Google
      </a>
    </>
  );
}
