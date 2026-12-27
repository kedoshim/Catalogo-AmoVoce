import { links } from "./topbar-links.js";

const scrollThreshold = 30;
const appearTopBarThreshold = 500;
const topbar = document.getElementById("topbar");

function syncTopbarHeight() {
    if (!topbar) return;
    const height = Math.round(topbar.getBoundingClientRect().height);
    if (height > 0) {
        document.documentElement.style.setProperty("--topbar-height", `${height}px`);
    }
}

if (topbar) {
    let lastScroll = window.scrollY;
    let ticking = false;

    const updateTopbarState = () => {
        const currentScroll = window.scrollY;
        const scrollAmount = Math.abs(currentScroll - lastScroll);

        if (currentScroll < appearTopBarThreshold) {
            topbar.classList.remove("hidden");
            topbar.classList.add("clear");
            document.documentElement.classList.remove("topbar-is-hidden");
            lastScroll = currentScroll;
            ticking = false;
            return;
        }

        if (scrollAmount < scrollThreshold) {
            lastScroll = currentScroll;
            ticking = false;
            return;
        }

        if (currentScroll > lastScroll) {
            topbar.classList.add("hidden");
            document.documentElement.classList.add("topbar-is-hidden");
        } else {
            topbar.classList.remove("hidden");
            topbar.classList.remove("clear");
            document.documentElement.classList.remove("topbar-is-hidden");
        }

        lastScroll = currentScroll;
        ticking = false;
    };

    syncTopbarHeight();
    window.addEventListener("resize", syncTopbarHeight, { passive: true });
    window.addEventListener("load", syncTopbarHeight, { passive: true });
    window.addEventListener(
        "scroll",
        () => {
            if (!ticking) {
                ticking = true;
                requestAnimationFrame(updateTopbarState);
            }
        },
        { passive: true }
    );
}

const navbar = document.getElementById("navbar");
if (navbar) {
    const isInPagesDir = window.location.pathname.includes("/pages/");
    links.forEach((link) => {
        let href = isInPagesDir ? (link.pagesPath || link.path) : link.path;
        if (isInPagesDir && href.startsWith("./pages/")) {
            href = href.replace("./pages/", "./");
        }
        if (href.startsWith("#") && !document.querySelector(href)) {
            return;
        }
        const a = document.createElement("a");
        a.href = href;
        a.textContent = link.label;
        navbar.appendChild(a);
    });
    syncTopbarHeight();
}
