document.addEventListener("DOMContentLoaded", () => {

    // Must match the breakpoint where styles.css switches to the hamburger menu
    const mobileNav = window.matchMedia('(max-width: 1024px)');


    // 1. Make placeholder links clickable with a friendly alert
    const dummyLinks = document.querySelectorAll('a.js-link');

    dummyLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            // Only prevent default if the link is exactly a hashtag
            if (link.getAttribute('href') === '#') {
                e.preventDefault();
                const featureName = link.getAttribute('data-name') || 'this feature';
                alert(`You clicked: ${featureName}.\n\nThis feature is coming soon!`);
            }
        });
    });


    // 2. Newsletter subscription interaction
    const newsletterForm = document.getElementById('newsletter-form');
    if (newsletterForm) {
        newsletterForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const email = newsletterForm.querySelector('input').value;
            alert(`Thank you! ${email} has been subscribed to FC Daily.`);
            newsletterForm.reset();
        });
    }


    // 3. Make Search Bar functional
    // (keydown instead of keypress, which is deprecated)
    const searchInput = document.getElementById('search-input');
    if (searchInput) {
        searchInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && searchInput.value.trim() !== "") {
                alert(`Searching Forensic Connect for: "${searchInput.value}"`);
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
            // FIX: on desktop the menu opens on hover, so the toggle must stay
            // a normal link. Before, preventDefault() ran at every screen size,
            // which stopped "Forensic Branches" from opening its own page.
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