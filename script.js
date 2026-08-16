(() => {
  'use strict';

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const header = document.querySelector('[data-header]');
  const menuToggle = document.querySelector('.menu-toggle');
  const nav = document.querySelector('.site-nav');
  const navLinks = [...document.querySelectorAll('.site-nav a[href^="#"]')];

  document.getElementById('year').textContent = new Date().getFullYear();

  const updateHeader = () => header.classList.toggle('scrolled', window.scrollY > 36);
  updateHeader();
  window.addEventListener('scroll', updateHeader, { passive: true });

  menuToggle.addEventListener('click', () => {
    const isOpen = document.body.classList.toggle('menu-open');
    menuToggle.setAttribute('aria-expanded', String(isOpen));
  });

  nav.addEventListener('click', event => {
    if (event.target.closest('a')) {
      document.body.classList.remove('menu-open');
      menuToggle.setAttribute('aria-expanded', 'false');
    }
  });

  const revealObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('in-view');
      revealObserver.unobserve(entry.target);
    });
  }, { threshold: .12, rootMargin: '0px 0px -7% 0px' });

  document.querySelectorAll('.reveal').forEach((element, index) => {
    element.style.transitionDelay = `${Math.min(index % 5, 4) * 55}ms`;
    revealObserver.observe(element);
  });

  // The opening statement should never depend on a scroll event to become legible.
  requestAnimationFrame(() => {
    document.querySelectorAll('.hero .reveal').forEach(element => element.classList.add('in-view'));
  });

  const sectionObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      navLinks.forEach(link => {
        link.classList.toggle('active', link.getAttribute('href') === `#${entry.target.id}`);
      });
    });
  }, { rootMargin: '-34% 0px -55%', threshold: 0 });

  document.querySelectorAll('main section[id]').forEach(section => sectionObserver.observe(section));

  const metricObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      const target = entry.target;
      const end = Number(target.dataset.count);
      const suffix = target.dataset.suffix || '';
      const duration = end > 100 ? 1150 : 900;
      const start = performance.now();

      const tick = now => {
        const progress = Math.min((now - start) / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        target.textContent = `${Math.round(end * eased)}${suffix}`;
        if (progress < 1) requestAnimationFrame(tick);
      };

      requestAnimationFrame(tick);
      metricObserver.unobserve(target);
    });
  }, { threshold: .5 });

  document.querySelectorAll('[data-count]').forEach(metric => metricObserver.observe(metric));

  const filters = [...document.querySelectorAll('.filter')];
  const publications = [...document.querySelectorAll('.publication')];

  filters.forEach(filter => {
    filter.addEventListener('click', () => {
      filters.forEach(button => button.classList.remove('active'));
      filter.classList.add('active');
      const topic = filter.dataset.filter;

      publications.forEach(publication => {
        publication.classList.toggle('hidden', topic !== 'all' && publication.dataset.topic !== topic);
      });
    });
  });

  const setupCarousel = carousel => {
    const track = carousel.querySelector('.carousel-track');
    const viewport = carousel.querySelector('.carousel-viewport');
    const slides = [...track.children];
    const previous = carousel.querySelector('[data-carousel-prev]');
    const next = carousel.querySelector('[data-carousel-next]');
    const current = carousel.querySelector('[data-carousel-current]');
    const total = carousel.querySelector('[data-carousel-total]');
    const dotsWrap = carousel.querySelector('[data-carousel-dots]');
    let activeIndex = 0;
    let touchStartX = null;
    let suppressClick = false;

    total.textContent = String(slides.length).padStart(2, '0');

    const dots = slides.map((slide, index) => {
      const dot = document.createElement('button');
      dot.className = 'carousel-dot';
      dot.type = 'button';
      dot.setAttribute('aria-label', `Go to slide ${index + 1}`);
      dot.addEventListener('click', () => moveTo(index));
      dotsWrap.appendChild(dot);
      return dot;
    });

    const moveTo = index => {
      activeIndex = (index + slides.length) % slides.length;
      track.style.transform = `translate3d(-${activeIndex * 100}%, 0, 0)`;
      current.textContent = String(activeIndex + 1).padStart(2, '0');

      slides.forEach((slide, slideIndex) => {
        const isActive = slideIndex === activeIndex;
        slide.classList.toggle('is-active', isActive);
        slide.setAttribute('aria-hidden', String(!isActive));
        slide.toggleAttribute('inert', !isActive);
      });

      dots.forEach((dot, dotIndex) => {
        const isActive = dotIndex === activeIndex;
        dot.classList.toggle('is-active', isActive);
        dot.setAttribute('aria-current', isActive ? 'true' : 'false');
      });
    };

    previous.addEventListener('click', () => moveTo(activeIndex - 1));
    next.addEventListener('click', () => moveTo(activeIndex + 1));

    carousel.addEventListener('keydown', event => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      moveTo(activeIndex + (event.key === 'ArrowRight' ? 1 : -1));
    });

    viewport.addEventListener('touchstart', event => {
      touchStartX = event.changedTouches[0].clientX;
      suppressClick = false;
    }, { passive: true });

    viewport.addEventListener('touchend', event => {
      if (touchStartX === null) return;
      const distance = event.changedTouches[0].clientX - touchStartX;
      touchStartX = null;
      if (Math.abs(distance) < 45) return;
      suppressClick = true;
      moveTo(activeIndex + (distance < 0 ? 1 : -1));
      window.setTimeout(() => { suppressClick = false; }, 400);
    }, { passive: true });

    viewport.addEventListener('click', event => {
      if (!suppressClick) return;
      event.preventDefault();
      event.stopPropagation();
      suppressClick = false;
    }, true);

    moveTo(0);
  };

  document.querySelectorAll('[data-carousel]').forEach(setupCarousel);

  if (window.matchMedia('(pointer: fine)').matches && !reducedMotion) {
    const dot = document.querySelector('.cursor-dot');
    const ring = document.querySelector('.cursor-ring');
    let pointerX = -100;
    let pointerY = -100;
    let ringX = -100;
    let ringY = -100;

    window.addEventListener('pointermove', event => {
      pointerX = event.clientX;
      pointerY = event.clientY;
      dot.style.transform = `translate3d(${pointerX}px, ${pointerY}px, 0)`;
      document.body.classList.add('cursor-ready');
    }, { passive: true });

    const followCursor = () => {
      ringX += (pointerX - ringX) * .16;
      ringY += (pointerY - ringY) * .16;
      ring.style.transform = `translate3d(${ringX}px, ${ringY}px, 0)`;
      requestAnimationFrame(followCursor);
    };
    followCursor();

    document.querySelectorAll('a, button, [data-research-card]').forEach(element => {
      element.addEventListener('mouseenter', () => document.body.classList.add('cursor-hover'));
      element.addEventListener('mouseleave', () => document.body.classList.remove('cursor-hover'));
    });

    window.addEventListener('pointerdown', event => {
      const ripple = document.createElement('span');
      ripple.className = 'click-ripple';
      ripple.style.left = `${event.clientX}px`;
      ripple.style.top = `${event.clientY}px`;
      document.body.appendChild(ripple);
      ripple.addEventListener('animationend', () => ripple.remove());

      for (let i = 0; i < 7; i += 1) {
        const particle = document.createElement('span');
        const angle = (Math.PI * 2 * i) / 7;
        const distance = 28 + Math.random() * 18;
        particle.className = 'click-particle';
        particle.style.left = `${event.clientX}px`;
        particle.style.top = `${event.clientY}px`;
        particle.style.setProperty('--px', `${Math.cos(angle) * distance}px`);
        particle.style.setProperty('--py', `${Math.sin(angle) * distance}px`);
        document.body.appendChild(particle);
        particle.addEventListener('animationend', () => particle.remove());
      }
    });

    document.querySelectorAll('.magnetic').forEach(element => {
      element.addEventListener('pointermove', event => {
        const rect = element.getBoundingClientRect();
        const x = (event.clientX - rect.left - rect.width / 2) * .12;
        const y = (event.clientY - rect.top - rect.height / 2) * .16;
        element.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      });
      element.addEventListener('pointerleave', () => {
        element.style.transform = 'translate3d(0, 0, 0)';
      });
    });
  }

  const setupCanvas = (canvas, renderer) => {
    if (!canvas) return;
    const context = canvas.getContext('2d');
    let width = 0;
    let height = 0;
    let dpr = 1;
    let frame;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const draw = time => {
      renderer(context, width, height, time * .001);
      if (!reducedMotion) frame = requestAnimationFrame(draw);
    };

    resize();
    window.addEventListener('resize', resize, { passive: true });
    draw(0);

    return () => cancelAnimationFrame(frame);
  };

  const ecgShape = [
    [0, 0], [.12, 0], [.16, -.08], [.2, .06], [.24, 0],
    [.34, 0], [.39, -.12], [.43, .48], [.48, -.82], [.52, .28],
    [.57, 0], [.67, 0], [.72, -.16], [.78, -.2], [.84, -.12], [.9, 0], [1, 0]
  ];

  setupCanvas(document.getElementById('signal-canvas'), (ctx, width, height, time) => {
    ctx.clearRect(0, 0, width, height);
    const baseY = height * .72;
    const amplitude = Math.min(52, height * .065);
    const segment = Math.max(230, width * .2);
    const offset = (time * 48) % segment;

    ctx.save();
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(255, 74, 87, .34)';
    ctx.shadowColor = 'rgba(255, 28, 59, .55)';
    ctx.shadowBlur = 8;
    ctx.beginPath();

    for (let repeat = -1; repeat < Math.ceil(width / segment) + 1; repeat += 1) {
      ecgShape.forEach(([x, y], index) => {
        const drawX = repeat * segment + x * segment + offset;
        const drawY = baseY + y * amplitude;
        if (repeat === -1 && index === 0) ctx.moveTo(drawX, drawY);
        else ctx.lineTo(drawX, drawY);
      });
    }
    ctx.stroke();
    ctx.restore();

    for (let i = 0; i < 18; i += 1) {
      const x = (width * .58 + i * 89 + time * (5 + i % 3)) % (width * .52) + width * .48;
      const y = (i * 137.5) % height;
      const alpha = .08 + .08 * Math.sin(time + i);
      ctx.beginPath();
      ctx.fillStyle = `rgba(255, 220, 205, ${Math.max(0, alpha)})`;
      ctx.arc(x, y, 1 + (i % 3), 0, Math.PI * 2);
      ctx.fill();
    }
  });

  setupCanvas(document.getElementById('contact-canvas'), (ctx, width, height, time) => {
    ctx.clearRect(0, 0, width, height);
    const centerX = width / 2;
    const centerY = height / 2;

    for (let ring = 0; ring < 7; ring += 1) {
      const radius = 90 + ring * 66 + Math.sin(time * 1.1 + ring) * 7;
      ctx.beginPath();
      ctx.strokeStyle = `rgba(209, 38, 59, ${.16 - ring * .014})`;
      ctx.lineWidth = 1;
      for (let i = 0; i <= 180; i += 1) {
        const angle = (i / 180) * Math.PI * 2;
        const wave = Math.sin(angle * 6 + time * 1.5 + ring) * (3 + ring * .25);
        const x = centerX + Math.cos(angle) * (radius + wave);
        const y = centerY + Math.sin(angle) * (radius + wave);
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    const beat = Math.pow(Math.max(0, Math.sin(time * Math.PI * 1.3)), 8);
    const glow = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, 90 + beat * 30);
    glow.addColorStop(0, `rgba(225, 32, 58, ${.2 + beat * .13})`);
    glow.addColorStop(1, 'rgba(115, 0, 20, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(centerX, centerY, 110 + beat * 30, 0, Math.PI * 2);
    ctx.fill();
  });

  if (!reducedMotion) {
    const heroImage = document.querySelector('.hero-image');
    window.addEventListener('scroll', () => {
      if (window.scrollY < window.innerHeight * 1.2) {
        heroImage.style.translate = `0 ${window.scrollY * .075}px`;
      }
    }, { passive: true });
  }
})();
