import { useLayoutEffect } from "react";
import { useLocation, useNavigationType } from "react-router-dom";

/** Start new pages at the top. Back and forward keep the browser's position. */
export function ScrollToTop() {
  const { pathname } = useLocation();
  const navigationType = useNavigationType();

  useLayoutEffect(() => {
    if (navigationType !== "POP") window.scrollTo(0, 0);
  }, [pathname, navigationType]);

  return null;
}
