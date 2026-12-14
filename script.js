document.addEventListener("DOMContentLoaded", () => {

    // Must match the breakpoint where styles.css switches to the hamburger menu
    const mobileNav = window.matchMedia('(max-width: 1024px)');


    // --- CUSTOM NOTIFICATION FUNCTION (text-message style, pinned to TOP) ---
    function showCustomAlert(message) {
        // Remove any existing notification instantly
        const existing = document.getElementById('fc-custom-alert');
        if (existing) existing.remove();

        // Inject styles once
        if (!document.getElementById('fc-alert-styles')) {
            const style = document.createElement('style');
            style.id = 'fc-alert-styles';
            style.textContent = `
                #fc-custom-alert {
                    position: fixed;
                    z-index: 99999;
                    top: 14px;
                    left: 14px;
                    right: 14px;
                    padding: 14px;
                    background: #ffffff;
                    border-radius: 26px;
                    box-shadow: 0 12px 40px rgba(0, 0, 0, 0.18);
                    font-family: Inter, -apple-system, BlinkMacSystemFont, sans-serif;
                    opacity: 0;
                    transform: translateY(-140%);
                    transition: opacity 0.35s ease, transform 0.35s cubic-bezier(.2,.9,.3,1.1);
                    pointer-events: none; /* never blocks clicks */
                }
                #fc-custom-alert.fc-alert--in {
                    opacity: 1;
                    transform: translateY(0);
                }
                #fc-custom-alert.fc-alert--out {
                    opacity: 0;
                    transform: translateY(-140%);
                }
                #fc-custom-alert .fc-alert-bubble {
                    position: relative;
                    background: #007aff;      /* iMessage blue */
                    color: #ffffff;
                    font-size: 19px;
                    padding: 20px 22px;
                    border-radius: 22px;
                    line-height: 1.45;
                    font-weight: 600;
                    text-align: left;
                    word-break: break-word;
                }
                /* Text-message tail (bottom-left) */
                #fc-custom-alert .fc-alert-bubble::before {
                    content: "";
                    position: absolute;
                    bottom: 0;
                    left: -7px;
                    width: 20px;
                    height: 20px;
                    background: #007aff;
                    border-bottom-right-radius: 16px;
                }
                /* Masks the tail so it curves like a real chat bubble */
                #fc-custom-alert .fc-alert-bubble::after {
                    content: "";
                    position: absolute;
                    bottom: 0;
                    left: -10px;
                    width: 10px;
                    height: 20px;
                    background: #ffffff;
                    border-bottom-right-radius: 10px;
                }
                /* Desktop: centered near the top */
                @media (min-width: 769px) {
                    #fc-custom-alert {
                        top: 24px;
                        left: 0;
                        right: 0;
                        margin: 0 auto;
                        width: min(480px, calc(100vw - 48px));
                        padding: 12px;
                    }
                    #fc-custom-alert .fc-alert-bubble {
                        font-size: 17px;
                        padding: 18px 24px;
                    }
                }
            `;
            document.head.appendChild(style);
        }

        // Build the bubble
        const alertBox = document.createElement('div');
        alertBox.id = 'fc-custom-alert';

        const bubble = document.createElement('div');
        bubble.className = 'fc-alert-bubble';
        bubble.textContent = message;
        alertBox.appendChild(bubble);

        document.body.appendChild(alertBox);

        // Force the browser to paint the hidden state BEFORE adding the class,
        // otherwise the transition may be skipped and it stays invisible.
        void alertBox.offsetHeight;
        alertBox.classList.add('fc-alert--in');

        // Slide out and remove after 3 seconds
        setTimeout(() => {
            alertBox.classList.remove('fc-alert--in');
            alertBox.classList.add('fc-alert--out');
            setTimeout(() => alertBox.remove(), 350);
        }, 3000);
    }


    // 1. Make placeholder links clickable with a friendly alert
    const dummyLinks = document.querySelectorAll('a.js-link');

    dummyLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            // Only prevent default if the link is exactly a hashtag
            if (link.getAttribute('href') === '#') {
                e.preventDefault();
                const featureName = link.getAttribute('data-name') || 'This feature';
                showCustomAlert(`${featureName} is coming soon!`);
            }
        });
    });


    // 2. Newsletter subscription interaction
    const newsletterForm = document.getElementById('newsletter-form');
    if (newsletterForm) {
        newsletterForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const email = newsletterForm.querySelector('input').value;
            showCustomAlert(`Thank you! ${email} has been subscribed.`);
            newsletterForm.reset();
        });
    }


    // 3. Make Search Bar functional
    const searchInput = document.getElementById('search-input');
    if (searchInput) {
        searchInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && searchInput.value.trim() !== "") {
                showCustomAlert(`Searching for: "${searchInput.value}"`);
                searchInput.value = "";
            }
        });
    }


    // 4. FAQ Accordion
    const detailsElements = document.querySelectorAll('.footer-faq details');
    detailsElements.forEach((targetDetail) => {
        targetDetail.addEventListener('click', () => {
            detailsElements.forEach((detail) => {
                if (detail !== targetDetail) {
                    detail.removeAttribute('open');
                }
            });
        });
    });


    // 5. Mobile Hamburger Menu
    const hamburger = document.querySelector('.hamburger');
    const mainNav   = document.querySelector('.main-nav');

    // Closes the hamburger menu and every open dropdown inside it
    function closeAllMenus() {
        if (mainNav) mainNav.classList.remove('open');
        if (hamburger) {
            hamburger.classList.remove('open');
            hamburger.setAttribute('aria-expanded', 'false');
        }
        document.querySelectorAll('.nav-dropdown.open').forEach(drop => {
            drop.classList.remove('open');
            drop.querySelector('.dropdown-toggle')
                ?.setAttribute('aria-expanded', 'false');
        });
    }

    if (hamburger && mainNav) {
        hamburger.addEventListener('click', () => {
            const isOpen = mainNav.classList.toggle('open');
            hamburger.classList.toggle('open', isOpen);
            hamburger.setAttribute('aria-expanded', isOpen);
        });

        // Close menu when clicking a normal link
        mainNav.querySelectorAll('a').forEach(link => {
            link.addEventListener('click', () => {
                // Don't close if it's inside a dropdown
                if (!link.closest('.nav-dropdown')) {
                    closeAllMenus();
                }
            });
        });
    }


    // 6. Dropdown toggles (tap to open on mobile, hover handles desktop)
    document.querySelectorAll('.nav-dropdown').forEach(dropdown => {
        const toggle = dropdown.querySelector('.dropdown-toggle');
        if (!toggle) return;

        toggle.addEventListener('click', (e) => {
            // On desktop the menu opens on hover, so the toggle must stay a normal link.
            if (!mobileNav.matches) return;

            e.preventDefault();
            e.stopPropagation();

            // Close other open dropdowns
            document.querySelectorAll('.nav-dropdown.open').forEach(openDrop => {
                if (openDrop !== dropdown) {
                    openDrop.classList.remove('open');
                    openDrop.querySelector('.dropdown-toggle')
                           ?.setAttribute('aria-expanded', 'false');
                }
            });

            // Toggle current one
            const isOpen = dropdown.classList.toggle('open');
            toggle.setAttribute('aria-expanded', isOpen);
        });
    });


    // Close dropdowns when clicking outside
    document.addEventListener('click', (e) => {
        if (!e.target.closest('.nav-dropdown')) {
            document.querySelectorAll('.nav-dropdown.open').forEach(drop => {
                drop.classList.remove('open');
                drop.querySelector('.dropdown-toggle')
                    ?.setAttribute('aria-expanded', 'false');
            });
        }
    });


    // Close menus with the Escape key
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') closeAllMenus();
    });


    // Reset the menu state when the window crosses the breakpoint,
    // so a menu left open on mobile doesn't carry over to desktop
    mobileNav.addEventListener('change', closeAllMenus);

});



/* DUCKDUCKGO BROWSER DETECTION */

if (navigator.userAgent.toLowerCase().includes("duckduckgo")) {
    document.documentElement.classList.add("duckduckgo-browser");
}