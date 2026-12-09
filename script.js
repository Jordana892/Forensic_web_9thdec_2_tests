document.addEventListener("DOMContentLoaded", () => {
    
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
    const searchInput = document.getElementById('search-input');
    if (searchInput) {
        searchInput.addEventListener('keypress', (e) => {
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
});