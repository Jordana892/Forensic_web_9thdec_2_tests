document.addEventListener("DOMContentLoaded", () => {

    const mobileNav = window.matchMedia('(max-width: 1024px)');

    // --- CUSTOM ALERT FUNCTION ---
    // This replaces the ugly default alert() with a dark blue popup
    function showCustomAlert(message) {
        // Remove any existing alert first
        const existing = document.getElementById('fc-custom-alert');
        if (existing) existing.remove();

        const alertBox = document.createElement('div');
        alertBox.id = 'fc-custom-alert';
        alertBox.textContent = message;
        
        // Style the popup
        alertBox.style.position = 'fixed';
        alertBox.style.bottom = '30px';
        alertBox.style.left = '50%';
        alertBox.style.transform = 'translateX(-50%)';
        alertBox.style.backgroundColor = '#001f3f'; // Dark Navy Blue
        alertBox.style.color = '#ffffff'; // White text
        alertBox.style.padding = '15px 25px';
        alertBox.style.borderRadius = '8px';
        alertBox.style.boxShadow = '0 4px 15px rgba(0,0,0,0.3)';
        alertBox.style.zIndex = '99999';
        alertBox.style.fontSize = '16px';
        alertBox.style.fontFamily = 'Inter, sans-serif';
        alertBox.style.fontWeight = '600';
        alertBox.style.textAlign = 'center';
        alertBox.style.transition = 'opacity 0.3s ease';
        alertBox.style.opacity = '1';
        alertBox.style.maxWidth = '90%';

        document.body.appendChild(alertBox);

        // Fade out and remove after 3 seconds
        setTimeout(() => {
            alertBox.style.opacity = '0';
            setTimeout(() => alertBox.remove(), 300);
        }, 3000);
    }

    // 1. Make placeholder links clickable with the custom alert
    const dummyLinks = document.querySelectorAll('a.js-link');
    dummyLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            if (link.getAttribute('href') === '#') {
                e.preventDefault();
                const featureName = link.getAttribute('data-name') || 'this feature';
                showCustomAlert(`🚧 ${featureName} is coming soon!`);
            }
        });
    });

    // 2. Newsletter subscription interaction
    const newsletterForm = document.getElementById('newsletter-form');
    if (newsletterForm) {
        newsletterForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const email = newsletterForm.querySelector('input').value;
            showCustomAlert(`✅ Thank you! ${email} has been subscribed.`);
            newsletterForm.reset();
        });
    }

    // 3. Make Search Bar functional
    const searchInput = document.getElementById('search-input');
    if (searchInput) {
        searchInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && searchInput.value.trim() !== "") {
                showCustomAlert(`🔍 Searching for: "${searchInput.value}"`);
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

    function closeAllMenus() {
        if (mainNav) mainNav.classList.remove('open');
        if (hamburger) {
            hamburger.classList.remove('open');
            hamburger.setAttribute('aria-expanded', 'false');
        }
        document.querySelectorAll('.nav-dropdown.open').forEach(drop => {
            drop.classList.remove('open');
            drop.querySelector('.dropdown-toggle')?.setAttribute('aria-expanded', 'false');
        });
    }

    if (hamburger && mainNav) {
        hamburger.addEventListener('click', () => {
            const isOpen = mainNav.classList.toggle('open');
            hamburger.classList.toggle('open', isOpen);
            hamburger.setAttribute('aria-expanded', isOpen);
        });

        mainNav.querySelectorAll('a').forEach(link => {
            link.addEventListener('click', () => {
                if (!link.closest('.nav-dropdown')) {
                    closeAllMenus();
                }
            });
        });
    }

    // 6. Dropdown toggles
    document.querySelectorAll('.nav-dropdown').forEach(dropdown => {
        const toggle = dropdown.querySelector('.dropdown-toggle');
        if (!toggle) return;

        toggle.addEventListener('click', (e) => {
            if (!mobileNav.matches) return;

            e.preventDefault();
            e.stopPropagation();

            document.querySelectorAll('.nav-dropdown.open').forEach(openDrop => {
                if (openDrop !== dropdown) {
                    openDrop.classList.remove('open');
                    openDrop.querySelector('.dropdown-toggle')?.setAttribute('aria-expanded', 'false');
                }
            });

            const isOpen = dropdown.classList.toggle('open');
            toggle.setAttribute('aria-expanded', isOpen);
        });
    });

    document.addEventListener('click', (e) => {
        if (!e.target.closest('.nav-dropdown')) {
            document.querySelectorAll('.nav-dropdown.open').forEach(drop => {
                drop.classList.remove('open');
                drop.querySelector('.dropdown-toggle')?.setAttribute('aria-expanded', 'false');
            });
        }
    });

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') closeAllMenus();
    });

    mobileNav.addEventListener('change', closeAllMenus);

});