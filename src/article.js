// Entry for the static article pages: the site's styles and fonts, plus Vercel Web Analytics
// (served from this domain, like on the home page). The article itself is plain HTML.
import { inject } from "@vercel/analytics";
import "./styles.css";

inject();

// On narrow screens the menu scrolls sideways; keep the focused link fully visible
document.querySelector(".top nav")?.addEventListener("focusin", (e) => {
  e.target.scrollIntoView?.({ block: "nearest", inline: "nearest" });
});
