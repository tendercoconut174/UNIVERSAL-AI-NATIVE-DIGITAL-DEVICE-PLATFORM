import { stored } from "./store";

/** Set by somebody who does not want their visits to be counted. */
export const uncounted = stored("nudge-uncounted", false);
export const asksForPrivacy = () => (navigator as { globalPrivacyControl?: boolean }).globalPrivacyControl === true;
/** Without cookies every page would look like a new visitor, so then nothing is counted. */
export const mayCount = () => !uncounted.get() && !asksForPrivacy() && navigator.cookieEnabled && !navigator.webdriver;
