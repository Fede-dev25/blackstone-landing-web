/**
 * Blackstone - Constructora
 * Main JavaScript
 */

'use strict';

document.addEventListener('DOMContentLoaded', () => {

  // ──────────────────────────────────────────────
  // 1. Navbar scroll effect
  // Adds "navbar-scrolled" class when the user scrolls past 50px
  // ──────────────────────────────────────────────
  const navbar = document.querySelector('.navbar');
  const scrollArrow = document.querySelector('.hero-scroll-arrow');

  if (navbar) {
    let lastScrollHandled = 0;
    const THROTTLE_MS = 100;

    const handleNavbarScroll = () => {
      const now = Date.now();
      if (now - lastScrollHandled < THROTTLE_MS) return;
      lastScrollHandled = now;

      if (window.scrollY > 50) {
        navbar.classList.add('navbar-scrolled');
      } else {
        navbar.classList.remove('navbar-scrolled');
      }

      // Hero scroll arrow: hide on scroll, show when back at top
      if (scrollArrow) {
        if (window.scrollY > 30) {
          scrollArrow.classList.add('hidden');
        } else {
          scrollArrow.classList.remove('hidden');
        }
      }
    };

    window.addEventListener('scroll', handleNavbarScroll, { passive: true });
    handleNavbarScroll();
  }

  // ──────────────────────────────────────────────
  // 2. Smooth scroll for nav links
  // Scrolls to the target section with an offset for the fixed navbar
  // ──────────────────────────────────────────────
  const NAVBAR_OFFSET = 70;
  const anchorLinks = document.querySelectorAll('a[href^="#"]');
  const navbarCollapse = document.querySelector('#navbarMain');

  anchorLinks.forEach((link) => {
    link.addEventListener('click', (e) => {
      const targetId = link.getAttribute('href');
      if (targetId === '#') return;

      const targetEl = document.querySelector(targetId);
      if (!targetEl) return;

      e.preventDefault();

      const targetPosition = targetEl.getBoundingClientRect().top + window.scrollY - NAVBAR_OFFSET;

      window.scrollTo({
        top: targetPosition,
        behavior: 'smooth',
      });

      // Close mobile navbar collapse after clicking a link
      if (navbarCollapse && navbarCollapse.classList.contains('show')) {
        const bsCollapse = bootstrap.Collapse.getInstance(navbarCollapse);
        if (bsCollapse) {
          bsCollapse.hide();
        }
      }
    });
  });

  // ──────────────────────────────────────────────
  // 3. Active nav link update on scroll
  // Uses Intersection Observer to highlight the nav link for the visible section
  // ──────────────────────────────────────────────
  const sections = document.querySelectorAll('main section[id]');
  const navLinks = document.querySelectorAll('.navbar-nav .nav-link');

  if (sections.length && navLinks.length) {
    const activeLinkObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const sectionId = entry.target.getAttribute('id');

            navLinks.forEach((link) => {
              link.classList.remove('active');
              link.removeAttribute('aria-current');

              if (link.getAttribute('href') === `#${sectionId}`) {
                link.classList.add('active');
                link.setAttribute('aria-current', 'page');
              }
            });
          }
        });
      },
      {
        // Top margin accounts for the fixed navbar; bottom margin ensures
        // the section is considered "active" when it occupies the upper portion
        rootMargin: `-${NAVBAR_OFFSET}px 0px -50% 0px`,
        threshold: 0,
      }
    );

    sections.forEach((section) => activeLinkObserver.observe(section));
  }

  // ──────────────────────────────────────────────
  // 4. Fade-in on scroll animation
  // Elements with class "fade-in" get class "visible" when they enter the viewport
  // ──────────────────────────────────────────────
  const fadeInElements = document.querySelectorAll('.fade-in');

  if (fadeInElements.length) {
    const fadeInObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible');
            observer.unobserve(entry.target);
          }
        });
      },
      {
        threshold: 0.1,
      }
    );

    fadeInElements.forEach((el) => fadeInObserver.observe(el));
  }

  // ──────────────────────────────────────────────
  // 5. Stat counter animation
  // Animates .stat-number elements from 0 to their data-target value over ~2 seconds
  // ──────────────────────────────────────────────
  const statNumbers = document.querySelectorAll('.stat-number');

  if (statNumbers.length) {
    let statsAnimated = false;

    const animateCounter = (el) => {
      const target = parseInt(el.getAttribute('data-target'), 10);
      if (isNaN(target)) return;

      const prefix = el.getAttribute('data-prefix') || '';
      const suffix = el.getAttribute('data-suffix') || '';
      const duration = 2000;
      const startTime = performance.now();

      const easeOutQuad = (t) => t * (2 - t);

      const updateCounter = (currentTime) => {
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);
        const easedProgress = easeOutQuad(progress);
        const currentValue = Math.round(easedProgress * target);

        el.textContent = prefix + currentValue.toLocaleString('es-AR') + suffix;

        if (progress < 1) {
          requestAnimationFrame(updateCounter);
        }
      };

      requestAnimationFrame(updateCounter);
    };

    // Find a common ancestor for the stat elements (e.g. a stats section)
    // Fall back to observing each element individually
    const statsSection =
      document.querySelector('.stats-section') ||
      document.querySelector('#stats') ||
      (statNumbers[0] && statNumbers[0].closest('section'));

    const statsObserverCallback = (entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting && !statsAnimated) {
          statsAnimated = true;
          statNumbers.forEach((el) => animateCounter(el));
          observer.unobserve(entry.target);
        }
      });
    };

    const statsObserver = new IntersectionObserver(statsObserverCallback, {
      threshold: 0.2,
    });

    if (statsSection) {
      statsObserver.observe(statsSection);
    } else {
      // If no parent section found, observe the first stat element
      statsObserver.observe(statNumbers[0]);
    }
  }

  // ──────────────────────────────────────────────
  // 6. Parallax effect (works on mobile + desktop)
  // Moves .hero-bg and .cta-bg based on scroll position
  // ──────────────────────────────────────────────
  const parallaxElements = document.querySelectorAll('.hero-bg, .cta-bg');

  if (parallaxElements.length) {
    let ticking = false;

    const updateParallax = () => {
      const scrollY = window.scrollY;

      parallaxElements.forEach((el) => {
        const section = el.parentElement;
        const sectionTop = section.offsetTop;
        const sectionHeight = section.offsetHeight;

        // Only calculate if section is near viewport
        if (scrollY + window.innerHeight > sectionTop && scrollY < sectionTop + sectionHeight) {
          const offset = (scrollY - sectionTop) * 0.3;
          el.style.transform = `translateY(${offset}px)`;
        }
      });

      ticking = false;
    };

    window.addEventListener('scroll', () => {
      if (!ticking) {
        requestAnimationFrame(updateParallax);
        ticking = true;
      }
    }, { passive: true });

    updateParallax();
  }

  // ──────────────────────────────────────────────
  // 7. Testimonial Carousel - responsive layout
  // Desktop: 2 pages of 3 cards. Mobile: 6 pages of 1 card.
  // ──────────────────────────────────────────────
  const testimonialCarousel = document.querySelector('#testimonialCarousel');

  if (testimonialCarousel) {
    const allCards = [];
    testimonialCarousel.querySelectorAll('.testimonial-card').forEach((card) => {
      allCards.push(card.cloneNode(true));
    });

    const dotsContainer = testimonialCarousel.querySelector('.carousel-indicators-custom');

    // Sync dots with current slide
    const syncDots = (activeIndex) => {
      dotsContainer.querySelectorAll('.carousel-dot').forEach((dot, i) => {
        dot.classList.toggle('active', i === activeIndex);
      });
    };

    const buildCarousel = () => {
      const isMobile = window.innerWidth < 768;
      const cardsPerSlide = isMobile ? 1 : 3;
      const inner = testimonialCarousel.querySelector('.carousel-inner');
      inner.innerHTML = '';

      const totalSlides = Math.ceil(allCards.length / cardsPerSlide);

      // Build slides
      for (let i = 0; i < totalSlides; i++) {
        const item = document.createElement('div');
        item.className = 'carousel-item' + (i === 0 ? ' active' : '');

        const row = document.createElement('div');
        row.className = 'row g-4';

        for (let j = 0; j < cardsPerSlide; j++) {
          const idx = i * cardsPerSlide + j;
          if (idx < allCards.length) {
            const col = document.createElement('div');
            col.className = isMobile ? 'col-12' : 'col-md-4';
            col.appendChild(allCards[idx].cloneNode(true));
            row.appendChild(col);
          }
        }
        item.appendChild(row);
        inner.appendChild(item);
      }

      // Rebuild dots
      dotsContainer.querySelectorAll('.carousel-dot').forEach((d) => d.remove());
      const nextBtn = dotsContainer.querySelector('.carousel-ctrl-next');

      for (let i = 0; i < totalSlides; i++) {
        const dot = document.createElement('button');
        dot.type = 'button';
        dot.className = 'carousel-dot' + (i === 0 ? ' active' : '');
        // Manual click handler instead of data-bs-slide-to for reliable sync
        const slideIndex = i;
        dot.addEventListener('click', () => {
          const bsInstance = bootstrap.Carousel.getInstance(testimonialCarousel);
          if (bsInstance) bsInstance.to(slideIndex);
          syncDots(slideIndex);
        });
        dotsContainer.insertBefore(dot, nextBtn);
      }

      // Reinit Bootstrap carousel
      const oldInstance = bootstrap.Carousel.getInstance(testimonialCarousel);
      if (oldInstance) oldInstance.dispose();
      const bsCarousel = new bootstrap.Carousel(testimonialCarousel, {
        interval: 4000,
        ride: 'carousel',
        wrap: true
      });
    };

    // Use 'slide' (not 'slid') to sync dots at the START of the transition
    testimonialCarousel.addEventListener('slide.bs.carousel', (e) => {
      syncDots(e.to);
    });

    // Build on load
    buildCarousel();

    // Rebuild on resize (only when crossing breakpoint)
    let lastMobile = window.innerWidth < 768;
    let resizeTimer;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        const nowMobile = window.innerWidth < 768;
        if (nowMobile !== lastMobile) {
          lastMobile = nowMobile;
          buildCarousel();
        }
      }, 300);
    });
  }

  // ──────────────────────────────────────────────
  // 8. WhatsApp widget toggle
  // ──────────────────────────────────────────────
  const whatsappToggle = document.querySelector('#whatsappToggle');
  const whatsappPopup = document.querySelector('#whatsappPopup');
  const whatsappClose = document.querySelector('#whatsappClose');

  if (whatsappToggle && whatsappPopup) {
    whatsappToggle.addEventListener('click', () => {
      whatsappPopup.classList.toggle('active');
    });

    if (whatsappClose) {
      whatsappClose.addEventListener('click', () => {
        whatsappPopup.classList.remove('active');
      });
    }

    // Close popup when clicking outside
    document.addEventListener('click', (e) => {
      if (!e.target.closest('#whatsappWidget')) {
        whatsappPopup.classList.remove('active');
      }
    });
  }

  // ──────────────────────────────────────────────
  // 9. Scroll to top button + mobile jitter fix
  // Fades floating buttons during active scroll on touch devices
  // ──────────────────────────────────────────────
  const scrollTopBtn = document.querySelector('#scrollTopBtn');
  const wppWidget = document.querySelector('#whatsappWidget');
  const isTouchDevice = 'ontouchstart' in window;
  let scrollTimer;

  if (scrollTopBtn) {
    const updateScrollBtn = () => {
      scrollTopBtn.classList.toggle('visible', window.scrollY > 600);
    };

    if (isTouchDevice) {
      window.addEventListener('scroll', () => {
        // Fade out during active scroll to avoid jitter
        if (wppWidget) wppWidget.style.opacity = '0.2';
        if (scrollTopBtn.classList.contains('visible')) scrollTopBtn.style.opacity = '0.2';

        clearTimeout(scrollTimer);
        scrollTimer = setTimeout(() => {
          if (wppWidget) wppWidget.style.opacity = '';
          scrollTopBtn.style.opacity = '';
          updateScrollBtn();
        }, 250);
      }, { passive: true });
    } else {
      window.addEventListener('scroll', updateScrollBtn, { passive: true });
    }

    scrollTopBtn.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    updateScrollBtn();
  }

  // ──────────────────────────────────────────────
  // 10. Contact form handling
  // Shows a confirmation message and resets the form on submit
  // ──────────────────────────────────────────────
  const contactForm =
    document.querySelector('#contactForm') ||
    document.querySelector('#contacto form') ||
    document.querySelector('form');

  if (contactForm) {
    contactForm.addEventListener('submit', (e) => {
      e.preventDefault();

      // Remove any existing success message
      const existing = contactForm.parentElement.querySelector('.form-success');
      if (existing) existing.remove();

      // Create inline success message
      const successDiv = document.createElement('div');
      successDiv.className = 'form-success';
      successDiv.innerHTML = `
        <i class="bi bi-check-circle-fill"></i>
        <p><strong>¡Gracias por contactarnos!</strong><br>Nos pondremos en contacto dentro de las próximas 24 horas.</p>
        <a href="https://wa.me/5493525626764?text=Hola%20Blackstone!%20Acabo%20de%20enviar%20una%20consulta%20por%20la%20web." target="_blank" rel="noopener noreferrer" class="form-success-wpp">
          <i class="bi bi-whatsapp"></i> ¿Preferís respuesta inmediata? Escribinos por WhatsApp
        </a>
      `;

      contactForm.parentElement.appendChild(successDiv);
      contactForm.reset();

      // Auto-hide after 8 seconds
      setTimeout(() => {
        successDiv.style.opacity = '0';
        setTimeout(() => successDiv.remove(), 500);
      }, 8000);
    });
  }

});
