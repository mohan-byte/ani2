document.addEventListener('DOMContentLoaded', function() {
    const isHomePage = window.location.pathname === '/' || window.location.hash === '#home' || window.location.hash === '';

    if (isHomePage) {
        // Find elements to animate
        const elementsToAnimate = document.querySelectorAll('.animate-in');
        const gifWrappers = document.querySelectorAll('.gif-wrapper');
        const startButton = document.querySelector('.btn-action.animate-in');

        // Initial setup (GSAP allows us to set the starting position easily)
        gsap.set(elementsToAnimate, { opacity: 0, y: 20 });
        gsap.set(gifWrappers, { scale: 0.9, opacity: 0 });
        gsap.set(startButton, { scale: 0.8 });

        // Create the main timeline for the entrance animation
        const tl = gsap.timeline({ defaults: { duration: 0.8, ease: "power3.out" } });

        tl.to(document.querySelector('.hero-section h2'), { opacity: 1, y: 0, duration: 1 })
          .to(document.querySelector('.hero-section p'), { opacity: 1, y: 0, duration: 0.8 }, "<0.2")
          .to(gifWrappers[0], { opacity: 1, scale: 1, rotation: -2, duration: 1.2, ease: "elastic.out(1, 0.5)" }, "<0.3")
          .to(gifWrappers[1], { opacity: 1, scale: 1, rotation: 2, duration: 1.2, ease: "elastic.out(1, 0.5)" }, "<")
          .to(startButton, { opacity: 1, y: 0, scale: 1, duration: 0.6 }, "<0.4");
    }
});