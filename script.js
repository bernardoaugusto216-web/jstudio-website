document.addEventListener('DOMContentLoaded', () => {
  //Register GSAP plugins & optimize ScrollTrigger
  if (typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined') {
    gsap.registerPlugin(ScrollTrigger);
    ScrollTrigger.config({
      limitCallbacks: true,
      ignoreMobileResize: true,
    });
  }
  
  // Initialize all modules
  initLenis();
  initCustomCursor();
  initParticles();
  initNavbar();
  initHeroAnimations();
  initStatsCounter();
  initScrollAnimations();
  initServiceCards();
  initTimeline();
  initPortfolioFilter();
  initTestimonialsCarousel();
  initFAQ();
  initModal();
  initServicePicker();
  initFormValidation();
  initMagneticButtons();
  initContainerScroll();
  initDeviceParallax();
  initCurrentYear();

  // Newsletter Form
  const newsletterForm = document.querySelector('.newsletter-form');
  if (newsletterForm) {
    newsletterForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const input = newsletterForm.querySelector('input');
      if (input && input.value.trim()) {
        input.value = '';
        input.placeholder = 'Inscrito com sucesso! ✓';
        setTimeout(() => { input.placeholder = 'Seu email'; }, 3000);
      }
    });
  }
});

function initLenis() {
  // PERFORMANCE: o smooth-scroll via JS (Lenis) foi desativado.
  // O scroll nativo do browser é instantâneo e acompanha a roda do rato
  // sem atraso. O Lenis só é usado se for carregado explicitamente.
  if (typeof Lenis === 'undefined') return;

  const lenis = new Lenis({
    duration: 0.6,
    smoothWheel: true,
    wheelMultiplier: 1.2,
  });

  if (typeof ScrollTrigger !== 'undefined' && typeof gsap !== 'undefined') {
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((time) => { lenis.raf(time * 1000); });
  } else {
    function raf(time) {
      lenis.raf(time);
      requestAnimationFrame(raf);
    }
    requestAnimationFrame(raf);
  }

  window.__lenis = lenis;
}

function initCustomCursor() {
  // Only on desktop (hover capable devices)
  if (window.matchMedia('(hover: none)').matches) return;
  
  const cursor = document.getElementById('customCursor');
  const follower = document.getElementById('cursorFollower');
  const glow = document.getElementById('cursorGlow');
  
  if (!cursor || !follower || !glow) return;
  
  let mouseX = 0, mouseY = 0;
  let cursorX = 0, cursorY = 0;
  let followerX = 0, followerY = 0;
  let rafId = null;

  // PERFORMANCE: usar transform (GPU) em vez de left/top (layout),
  // e só correr o loop enquanto o cursor se está a mover.
  [cursor, follower, glow].forEach(el => {
    el.style.left = '0px';
    el.style.top = '0px';
    el.style.willChange = 'transform';
  });

  document.addEventListener('mousemove', (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;
    if (rafId === null) rafId = requestAnimationFrame(animate);
  }, { passive: true });

  function animate() {
    cursorX += (mouseX - cursorX) * 0.5;
    cursorY += (mouseY - cursorY) * 0.5;
    followerX += (mouseX - followerX) * 0.15;
    followerY += (mouseY - followerY) * 0.15;

    cursor.style.transform = `translate3d(${cursorX}px, ${cursorY}px, 0) translate(-50%, -50%)`;
    follower.style.transform = `translate3d(${followerX}px, ${followerY}px, 0) translate(-50%, -50%)`;
    glow.style.transform = `translate3d(${mouseX}px, ${mouseY}px, 0) translate(-50%, -50%)`;

    // Parar o loop quando o seguidor alcança o rato
    if (Math.abs(mouseX - followerX) < 0.1 && Math.abs(mouseY - followerY) < 0.1) {
      rafId = null;
      return;
    }
    rafId = requestAnimationFrame(animate);
  }
  
  // Hover effects via event delegation (evita dezenas de listeners individuais)
  const hoverSelector = 'a, button, .service-card, .portfolio-item, .tech-item, .faq-question';
  let isHoveringInteractive = false;
  document.addEventListener('mouseover', (e) => {
    const match = Boolean(e.target && e.target.closest && e.target.closest(hoverSelector));
    if (match !== isHoveringInteractive) {
      isHoveringInteractive = match;
      cursor.classList.toggle('cursor-hover', match);
      follower.classList.toggle('cursor-hover', match);
    }
  }, { passive: true });
}

function initParticles() {
  const canvas = document.getElementById('particlesCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  
  let width, height;
  let dpr = Math.min(window.devicePixelRatio || 1, 1.5); // PERFORMANCE: limitar resolução do canvas
  let particles = [];
  let ambientMotes = [];
  let energyPulses = [];
  
  // Responsive particle density — reduced for performance
  const getParticleCount = () => {
    if (window.innerWidth < 480) return 14;
    if (window.innerWidth < 768) return 22;
    return 45;
  };
  const getMoteCount = () => {
    if (window.innerWidth < 480) return 8;
    if (window.innerWidth < 768) return 12;
    return 25;
  };
  const maxDistance = 165;
  const maxDistanceSq = maxDistance * maxDistance;
  const mouseDistance = 190;
  
  // Interactive mouse state
  const mouse = {
    x: null,
    y: null,
    targetX: null,
    targetY: null,
    radius: mouseDistance,
    isActive: false
  };

  window.addEventListener('mousemove', (e) => {
    mouse.targetX = e.clientX;
    mouse.targetY = e.clientY;
    mouse.isActive = true;
  }, { passive: true });

  window.addEventListener('mouseleave', () => {
    mouse.targetX = null;
    mouse.targetY = null;
    mouse.isActive = false;
  });

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    width = window.innerWidth;
    height = window.innerHeight;
    
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    
    initObjects();
  }

  // Neural Node Particle
  class NeuralParticle {
    constructor() {
      this.reset(true);
    }
    
    reset(initial = false) {
      this.x = initial ? Math.random() * width : (Math.random() > 0.5 ? 0 : width);
      this.y = Math.random() * height;
      this.baseVx = (Math.random() - 0.5) * 0.45;
      this.baseVy = (Math.random() - 0.5) * 0.45;
      this.vx = this.baseVx;
      this.vy = this.baseVy;
      
      this.baseRadius = Math.random() * 2.2 + 1.2;
      this.radius = this.baseRadius;
      
      this.baseOpacity = Math.random() * 0.45 + 0.3;
      this.opacity = this.baseOpacity;
      
      this.pulseSpeed = Math.random() * 0.03 + 0.01;
      this.pulse = Math.random() * Math.PI * 2;
      
      // Dark orange & brownish amber spectrum
      const palettes = [
        { color: '211, 84, 0', glow: 'rgba(211, 84, 0, 0.85)' },    // Deep burnt orange
        { color: '184, 68, 10', glow: 'rgba(184, 68, 10, 0.8)' },   // Warm brownish terracotta
        { color: '230, 81, 0', glow: 'rgba(230, 81, 0, 0.85)' },    // Dark amber orange
        { color: '243, 134, 18', glow: 'rgba(243, 134, 18, 0.9)' }  // Warm cognac highlight
      ];
      const selected = palettes[Math.floor(Math.random() * palettes.length)];
      this.rgb = selected.color;
      this.glowColor = selected.glow;
      this.flashIntensity = 0;
    }
    
    update() {
      // Harmonic pulse
      this.pulse += this.pulseSpeed;
      this.opacity = this.baseOpacity + Math.sin(this.pulse) * 0.18 + this.flashIntensity;
      this.radius = this.baseRadius + Math.sin(this.pulse) * 0.4 + (this.flashIntensity * 1.5);
      
      if (this.flashIntensity > 0) {
        this.flashIntensity *= 0.92;
        if (this.flashIntensity < 0.01) this.flashIntensity = 0;
      }
      
      // Mouse interaction (soft attraction / gentle deflection)
      if (mouse.isActive && mouse.x !== null) {
        const dx = mouse.x - this.x;
        const dy = mouse.y - this.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        
        if (dist < mouse.radius && dist > 0) {
          const force = (1 - dist / mouse.radius) * 0.08;
          this.vx += (dx / dist) * force;
          this.vy += (dy / dist) * force;
        }
      }
      
      // Apply friction towards base speed
      this.vx = this.vx * 0.98 + this.baseVx * 0.02;
      this.vy = this.vy * 0.98 + this.baseVy * 0.02;
      
      this.x += this.vx;
      this.y += this.vy;
      
      // Wrap around edges smoothly
      if (this.x < -20) this.x = width + 20;
      else if (this.x > width + 20) this.x = -20;
      if (this.y < -20) this.y = height + 20;
      else if (this.y > height + 20) this.y = -20;
    }
    
    draw() {
      // PERFORMANCE: shadowBlur é muito caro no canvas; simulamos o brilho
      // com um halo semitransparente (2 arcos simples, sem save/restore).
      const currentOpacity = Math.max(0, Math.min(1, this.opacity));
      const r = Math.max(0.5, this.radius);
      ctx.beginPath();
      ctx.arc(this.x, this.y, r * 2.6, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${this.rgb}, ${currentOpacity * 0.18})`;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(this.x, this.y, r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${this.rgb}, ${currentOpacity})`;
      ctx.fill();
    }
  }

  // Deep Background Floating Motes (Subtle Parallax / Bokeh Star Dust)
  class AmbientMote {
    constructor() {
      this.x = Math.random() * width;
      this.y = Math.random() * height;
      this.vx = (Math.random() - 0.5) * 0.18;
      this.vy = -Math.random() * 0.25 - 0.05; // Gentle upward floating
      this.radius = Math.random() * 1.3 + 0.4;
      this.alpha = Math.random() * 0.3 + 0.08;
      this.pulse = Math.random() * Math.PI;
      this.pulseSpeed = Math.random() * 0.015 + 0.005;
    }
    
    update() {
      this.x += this.vx;
      this.y += this.vy;
      this.pulse += this.pulseSpeed;
      
      if (this.y < -10) this.y = height + 10;
      if (this.x < -10) this.x = width + 10;
      else if (this.x > width + 10) this.x = -10;
    }
    
    draw() {
      const a = this.alpha + Math.sin(this.pulse) * 0.08;
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(205, 85, 15, ${Math.max(0, a)})`;
      ctx.fill();
    }
  }

  // Energy Data Pulses traveling between connected nodes
  class EnergyPulse {
    constructor(p1, p2) {
      this.p1 = p1;
      this.p2 = p2;
      this.progress = 0;
      this.speed = Math.random() * 0.02 + 0.018; // Speed along line
      this.size = Math.random() * 1.8 + 1.2;
      this.alive = true;
    }
    
    update() {
      this.progress += this.speed;
      if (this.progress >= 1) {
        this.alive = false;
        // Trigger a flash on destination particle
        this.p2.flashIntensity = 0.5;
      }
    }
    
    draw() {
      if (!this.alive) return;
      const currentX = this.p1.x + (this.p2.x - this.p1.x) * this.progress;
      const currentY = this.p1.y + (this.p2.y - this.p1.y) * this.progress;
      
      ctx.beginPath();
      ctx.arc(currentX, currentY, this.size * 2.2, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(243, 134, 18, 0.25)';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(currentX, currentY, this.size, 0, Math.PI * 2);
      ctx.fillStyle = '#FFF0E5';
      ctx.fill();
    }
  }

  function initObjects() {
    particles = [];
    ambientMotes = [];
    energyPulses = [];
    
    const count = getParticleCount();
    const motesCount = getMoteCount();
    
    for (let i = 0; i < count; i++) {
      particles.push(new NeuralParticle());
    }
    for (let i = 0; i < motesCount; i++) {
      ambientMotes.push(new AmbientMote());
    }
  }

  function handleEnergyPulses() {
    // Random chance to launch new energy pulse between nearby particles
    if (energyPulses.length < 5 && Math.random() < 0.04 && particles.length > 2) {
      const idx1 = Math.floor(Math.random() * particles.length);
      const p1 = particles[idx1];
      
      // Find a close neighbor
      for (let j = 0; j < particles.length; j++) {
        if (idx1 === j) continue;
        const p2 = particles[j];
        const dx = p1.x - p2.x;
        const dy = p1.y - p2.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        
        if (dist < maxDistance) {
          energyPulses.push(new EnergyPulse(p1, p2));
          break;
        }
      }
    }
    
    for (let i = energyPulses.length - 1; i >= 0; i--) {
      const ep = energyPulses[i];
      ep.update();
      ep.draw();
      if (!ep.alive) {
        energyPulses.splice(i, 1);
      }
    }
  }

  function drawConnections() {
    const len = particles.length;
    const mouseOn = mouse.isActive && mouse.x !== null;
    const mouseRadiusSq = mouse.radius * mouse.radius;
    ctx.lineWidth = 0.65;
    for (let i = 0; i < len; i++) {
      const p1 = particles[i];
      
      // Connect to mouse if within radius
      if (mouseOn) {
        const mdx = p1.x - mouse.x;
        const mdy = p1.y - mouse.y;
        const mdistSq = mdx * mdx + mdy * mdy;
        if (mdistSq < mouseRadiusSq) {
          const mOpacity = (1 - Math.sqrt(mdistSq) / mouse.radius) * 0.28;
          ctx.beginPath();
          ctx.moveTo(p1.x, p1.y);
          ctx.lineTo(mouse.x, mouse.y);
          ctx.strokeStyle = `rgba(230, 95, 15, ${mOpacity})`;
          ctx.stroke();
        }
      }
      
      // Connect with neighboring particles (distância ao quadrado: evita sqrt desnecessários)
      for (let j = i + 1; j < len; j++) {
        const p2 = particles[j];
        const dx = p1.x - p2.x;
        const dy = p1.y - p2.y;
        const distSq = dx * dx + dy * dy;
        
        if (distSq < maxDistanceSq) {
          const opacity = (1 - Math.sqrt(distSq) / maxDistance) * 0.16;
          ctx.beginPath();
          ctx.moveTo(p1.x, p1.y);
          ctx.lineTo(p2.x, p2.y);
          ctx.strokeStyle = `rgba(195, 75, 10, ${opacity})`;
          ctx.stroke();
        }
      }
    }
  }

  let animationFrameId;
  let isRunning = true;
  let isScrolling = false;
  let scrollTimer = null;

  // PERFORMANCE: congelar o canvas enquanto o utilizador faz scroll,
  // libertando a thread principal/GPU para um scroll fluido.
  window.addEventListener('scroll', () => {
    isScrolling = true;
    clearTimeout(scrollTimer);
    scrollTimer = setTimeout(() => { isScrolling = false; }, 150);
  }, { passive: true });

  // PERFORMANCE: limitar o canvas de partículas a ~30fps (33ms por frame)
  // e pausar durante o scroll — corta o uso de CPU/GPU pela metade sem perda visual.
  let lastFrameTime = 0;
  const FRAME_INTERVAL = 33;

  function animate(timestamp = 0) {
    if (!isRunning) return;
    animationFrameId = requestAnimationFrame(animate);
    if (isScrolling) return;
    if (timestamp - lastFrameTime < FRAME_INTERVAL) return;
    lastFrameTime = timestamp;
    
    // Smooth mouse coordinate interpolation
    if (mouse.targetX !== null && mouse.targetY !== null) {
      if (mouse.x === null) {
        mouse.x = mouse.targetX;
        mouse.y = mouse.targetY;
      } else {
        mouse.x += (mouse.targetX - mouse.x) * 0.12;
        mouse.y += (mouse.targetY - mouse.y) * 0.12;
      }
    }
    
    ctx.clearRect(0, 0, width, height);
    
    // 1. Draw ambient floating motes
    for (let i = 0; i < ambientMotes.length; i++) {
      ambientMotes[i].update();
      ambientMotes[i].draw();
    }
    
    // 2. Draw neural node particles
    for (let i = 0; i < particles.length; i++) {
      particles[i].update();
      particles[i].draw();
    }
    
    // 3. Draw connecting mesh & mouse laser threads
    drawConnections();
    
    // 4. Update & draw energy data pulses
    handleEnergyPulses();
  }

  // Handle visibility change to save resources
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      isRunning = false;
      cancelAnimationFrame(animationFrameId);
    } else if (!isRunning && !reducedMotion) {
      isRunning = true;
      animationFrameId = requestAnimationFrame(animate);
    }
  });

  // Debounce do resize; em mobile ignorar mudanças só de altura
  // (a barra de endereço a aparecer/desaparecer durante o scroll).
  let resizeTimer = null;
  let lastWidth = window.innerWidth;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      const isTouch = window.matchMedia('(hover: none)').matches;
      if (isTouch && window.innerWidth === lastWidth) return;
      lastWidth = window.innerWidth;
      resize();
    }, 200);
  });

  resize();

  // Respeitar utilizadores que preferem menos movimento: desenhar 1 frame estático
  if (reducedMotion) {
    isRunning = true;
    animate();
    isRunning = false;
    cancelAnimationFrame(animationFrameId);
    return;
  }
  animate();
}

function initNavbar() {
  const navbar = document.getElementById('navbar');
  if (!navbar) return;
  const navToggle = document.getElementById('navToggle');
  const mobileMenu = document.getElementById('mobileMenu');
  
  // Scroll effect (passive + rAF: não bloqueia o scroll)
  let navTicking = false;
  let isScrolledState = null;
  const updateNavbar = () => {
    const scrolled = window.scrollY > 50;
    if (scrolled !== isScrolledState) {
      navbar.classList.toggle('scrolled', scrolled);
      isScrolledState = scrolled;
    }
    navTicking = false;
  };
  window.addEventListener('scroll', () => {
    if (!navTicking) {
      navTicking = true;
      requestAnimationFrame(updateNavbar);
    }
  }, { passive: true });
  updateNavbar();
  
  // Mobile menu toggle
  if (navToggle && mobileMenu) {
    navToggle.addEventListener('click', () => {
      navToggle.classList.toggle('active');
      mobileMenu.classList.toggle('active');
      document.body.classList.toggle('overflow-hidden');
    });
    
    // Close mobile menu when clicking a link
    mobileMenu.querySelectorAll('.nav-link').forEach(link => {
      link.addEventListener('click', () => {
        navToggle.classList.remove('active');
        mobileMenu.classList.remove('active');
        document.body.classList.remove('overflow-hidden');
      });
    });
  }
  
  // Smooth scroll for nav links
  document.querySelectorAll('a[href^="#"]').forEach(link => {
    link.addEventListener('click', (e) => {
      const targetId = link.getAttribute('href');
      if (targetId === '#') return;
      const target = document.querySelector(targetId);
      if (target) {
        e.preventDefault();
        const offset = navbar.offsetHeight;
        const targetPosition = target.getBoundingClientRect().top + window.scrollY - offset;
        if (window.__lenis) {
          window.__lenis.scrollTo(targetPosition);
        } else {
          window.scrollTo({ top: targetPosition, behavior: 'smooth' });
        }
      }
    });
  });
  
  // Active link highlighting (IntersectionObserver: sem leituras de layout no scroll)
  const sections = document.querySelectorAll('section[id]');
  const navLinks = document.querySelectorAll('.nav-link');

  if ('IntersectionObserver' in window && sections.length) {
    const sectionObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const id = entry.target.getAttribute('id');
        navLinks.forEach(link => {
          link.classList.toggle('active', link.getAttribute('href') === '#' + id);
        });
      });
    }, { rootMargin: '-200px 0px -55% 0px', threshold: 0 });
    sections.forEach(section => sectionObserver.observe(section));
  }
}

function initHeroAnimations() {
  if (typeof gsap === 'undefined') return;

  const isMobile = window.innerWidth <= 768;
  const elements = ['.hero-badge', '.hero-title', '.hero-description', '.hero-buttons', '.hero-clients'];

  if (isMobile) {
    // Immediate visibility guarantee on mobile devices
    gsap.set(elements, { opacity: 1, y: 0, clearProps: 'all' });
    const mTl = gsap.timeline({ defaults: { ease: 'power2.out' } });
    mTl
      .fromTo('.hero-badge', { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.35, delay: 0.1 })
      .fromTo('.hero-title', { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.45 }, '-=0.15')
      .fromTo('.hero-description', { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.4 }, '-=0.2')
      .fromTo('.hero-buttons', { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.35 }, '-=0.15')
      .fromTo('.hero-clients', { opacity: 0 }, { opacity: 1, duration: 0.35 }, '-=0.15');
    return;
  }

  const heroTl = gsap.timeline({ 
    defaults: { ease: 'power3.out' },
    onComplete: () => {
      // Clear properties to prevent any CSS interference
      gsap.set(elements, { clearProps: 'opacity,transform' });
    }
  });
  
  if (document.querySelector('.hero-badge')) {
    heroTl
      .from('.hero-badge', { opacity: 0, y: 20, duration: 0.6, delay: 0.25 })
      .from('.hero-title', { opacity: 0, y: 40, duration: 0.8 }, '-=0.35')
      .from('.hero-description', { opacity: 0, y: 30, duration: 0.6 }, '-=0.4')
      .from('.hero-buttons .btn-primary', { opacity: 0, y: 20, duration: 0.5 }, '-=0.3')
      .from('.hero-buttons .btn-secondary', { opacity: 0, y: 20, duration: 0.5 }, '-=0.3')
      .from('.hero-clients', { opacity: 0, y: 20, duration: 0.6 }, '-=0.2')
      .from('.hero-video-container', { opacity: 0, scale: 0.95, duration: 0.8 }, '-=0.5');
  }
}

function initStatsCounter() {
  if (typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined') return;
  const statNumbers = document.querySelectorAll('.stat-number');
  
  statNumbers.forEach(stat => {
    const target = parseInt(stat.dataset.target);
    const suffix = stat.dataset.suffix || '';
    const prefix = stat.dataset.prefix || '';
    
    ScrollTrigger.create({
      trigger: stat,
      start: 'top 80%',
      onEnter: () => {
        gsap.to(stat, {
          duration: 2,
          ease: 'power2.out',
          onUpdate: function() {
            const progress = this.progress();
            const current = Math.round(target * progress);
            stat.textContent = prefix + current + suffix;
          },
          onComplete: () => {
            stat.textContent = prefix + target + suffix;
          }
        });
      },
      once: true
    });
  });
}

function initScrollAnimations() {
  if (typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined') return;
  
  // Fade in and slide up for section headers
  gsap.utils.toArray('.section-header').forEach(header => {
    gsap.from(header, {
      scrollTrigger: {
        trigger: header,
        start: 'top 85%',
        toggleActions: 'play none none none'
      },
      opacity: 0,
      y: 50,
      duration: 0.8,
      ease: 'power3.out'
    });
  });
  
  // Stagger animations for grid items
  const grids = [
    { selector: '.differentials-grid .differential-card', stagger: 0.1 },
    { selector: '.tech-grid .tech-item', stagger: 0.05 },
  ];
  
  grids.forEach(({ selector, stagger }) => {
    const items = gsap.utils.toArray(selector);
    if (items.length === 0) return;
    
    gsap.from(items, {
      scrollTrigger: {
        trigger: items[0].parentElement,
        start: 'top 80%',
        toggleActions: 'play none none none'
      },
      opacity: 0,
      y: 40,
      duration: 0.6,
      stagger: stagger,
      ease: 'power3.out'
    });
  });
  
  // Portfolio items with scale
  const portfolioItems = gsap.utils.toArray('.portfolio-item');
  if (portfolioItems.length > 0) {
    portfolioItems.forEach((item, i) => {
      gsap.from(item, {
        scrollTrigger: {
          trigger: item,
          start: 'top 85%',
          toggleActions: 'play none none none'
        },
        opacity: 0,
        y: 30,
        scale: 0.95,
        duration: 0.6,
        delay: i * 0.1,
        ease: 'power3.out'
      });
    });
  }
  
  // Stats section
  if (document.querySelector('.stat-item')) {
    gsap.from('.stat-item', {
      scrollTrigger: {
        trigger: '.stats',
        start: 'top 85%',
      },
      opacity: 0,
      y: 30,
      duration: 0.6,
      stagger: 0.1,
      ease: 'power3.out'
    });
  }
  
  // CTA section
  if (document.querySelector('.cta-content')) {
    gsap.from('.cta-content', {
      scrollTrigger: {
        trigger: '.cta',
        start: 'top 80%',
      },
      opacity: 0,
      y: 50,
      duration: 0.8,
      ease: 'power3.out'
    });
  }
  
  // FAQ items
  const faqItems = gsap.utils.toArray('.faq-item');
  if (faqItems.length > 0) {
    faqItems.forEach((item, i) => {
      gsap.from(item, {
        scrollTrigger: {
          trigger: item,
          start: 'top 90%',
        },
        opacity: 0,
        x: -30,
        duration: 0.5,
        delay: i * 0.08,
        ease: 'power3.out'
      });
    });
  }
}

function initServiceCards() {
  const container = document.getElementById('servicesFanStage');
  const allCards = Array.from(document.querySelectorAll('.service-card.fan-card'));
  const deptBtns = document.querySelectorAll('.dept-btn');
  const prevBtn = document.getElementById('fanPrevBtn');
  const nextBtn = document.getElementById('fanNextBtn');
  const dotsContainer = document.getElementById('fanDots');
  
  if (!container || allCards.length === 0) return;

  const MAX_VISIBLE = 7;
  const HALF = 3;

  const FAN_POSITIONS = [
    { rot: -21, scale: 0.7756, x: -30, y: 7.3, zIndex: 1 },
    { rot: -14, scale: 0.8498, x: -22, y: 4.0, zIndex: 2 },
    { rot: -7,  scale: 0.9346, x: -11, y: 1.3, zIndex: 3 },
    { rot: 0,   scale: 1.0,    x: 0,   y: 0.0, zIndex: 10 },
    { rot: 7,   scale: 0.9346, x: 11,  y: 1.3, zIndex: 3 },
    { rot: 14,  scale: 0.8498, x: 22,  y: 4.0, zIndex: 2 },
    { rot: 21,  scale: 0.7756, x: 30,  y: 7.3, zIndex: 1 },
  ];

  function getResponsiveMultiplier(width) {
    if (width < 480) return 0.28;
    if (width < 640) return 0.38;
    if (width < 768) return 0.52;
    if (width < 1024) return 0.76;
    return 1.0;
  }

  function getHeightMultiplier(width) {
    let idealPx;
    if (width < 480) idealPx = 22 * 16;
    else if (width < 640) idealPx = 26 * 16;
    else if (width < 768) idealPx = 28 * 16;
    else if (width < 1024) idealPx = 34 * 16;
    else idealPx = 38 * 16;

    const available = window.innerHeight * 0.7;
    if (available >= idealPx) return 1;
    return Math.max(0.6, available / idealPx);
  }

  function getSlotConfig(totalCards, slot) {
    if (totalCards >= MAX_VISIBLE) return FAN_POSITIONS[slot];
    const center = totalCards >> 1;
    const distance = totalCards > 1 ? (slot - center) / center : 0;
    const absDistance = Math.abs(distance);
    return {
      rot: distance * 21,
      scale: 1.0 - 0.2244 * absDistance * absDistance,
      x: distance * 30,
      y: absDistance * absDistance * 7.3,
      zIndex: 10 - Math.abs(slot - center),
    };
  }

  let currentDept = 'all';
  let activeCards = [...allCards];
  let totalCards = activeCards.length;
  let needsPagination = totalCards > MAX_VISIBLE;
  let centerIndex = needsPagination ? HALF : totalCards >> 1;
  let isAnimating = false;
  let hasEntered = false;
  let direction = null;
  let prevVisible = new Set();
  let activeHoverSlot = null;
  let leaveTimer = null;

  function getVisibleMap(center) {
    const map = new Map();
    if (!needsPagination) {
      activeCards.forEach((_, i) => map.set(i, i));
      return map;
    }
    for (let slot = 0; slot < MAX_VISIBLE; slot++) {
      const idx = ((center + slot - HALF) % totalCards + totalCards) % totalCards;
      map.set(idx, slot);
    }
    return map;
  }

  function renderDots() {
    if (!dotsContainer) return;
    dotsContainer.innerHTML = '';
    
    if (!needsPagination) {
      dotsContainer.style.display = 'none';
      return;
    }
    dotsContainer.style.display = 'flex';

    activeCards.forEach((_, i) => {
      const dot = document.createElement('button');
      dot.className = `fan-dot ${i === centerIndex ? 'active' : ''}`;
      dot.setAttribute('aria-label', `Ir para o serviço ${i + 1}`);
      dot.addEventListener('click', () => {
        if (isAnimating || i === centerIndex) return;
        direction = i > centerIndex ? 'right' : 'left';
        centerIndex = i;
        updateCarousel();
      });
      dotsContainer.appendChild(dot);
    });
  }

  function updateCarousel(isFirstMount = false) {
    if (!container || !totalCards) return;

    const visibleMap = getVisibleMap(centerIndex);
    const previouslyVisible = prevVisible;
    const multiplier = getResponsiveMultiplier(window.innerWidth);
    const hMult = getHeightMultiplier(window.innerWidth);
    const slotCount = needsPagination ? MAX_VISIBLE : totalCards;
    const config = (slot) => getSlotConfig(slotCount, slot);

    if (isFirstMount) isAnimating = true;

    // Hide inactive cards (filtered out)
    allCards.forEach(card => {
      if (!activeCards.includes(card)) {
        card.style.display = 'none';
        if (typeof gsap !== 'undefined') {
          gsap.set(card, { opacity: 0, scale: 0.3, zIndex: 0 });
        }
      } else {
        card.style.display = 'flex';
      }
    });

    let completedCount = 0;
    const visibleCount = visibleMap.size;
    const onCardDone = () => {
      if (++completedCount >= visibleCount) {
        isAnimating = false;
        if (isFirstMount) hasEntered = true;
      }
    };

    activeCards.forEach((card, cardIndex) => {
      const slot = visibleMap.get(cardIndex);
      const wasVisible = previouslyVisible.has(cardIndex);

      if (slot !== undefined) {
        const { x, y, rot, scale, zIndex } = config(slot);
        const target = {
          x: `${x * multiplier}rem`,
          y: `${y * hMult}rem`,
          rotation: rot,
          scale,
          opacity: 1,
          zIndex,
        };

        if (typeof gsap !== 'undefined') {
          if (isFirstMount) {
            gsap.set(card, { x: 0, y: `${12 * hMult}rem`, rotation: 0, scale: 0.5, opacity: 0 });
            gsap.to(card, { ...target, duration: 1.1, ease: 'elastic.out(1.05,.78)', delay: 0.1 + slot * 0.05, onComplete: onCardDone });
          } else if (!wasVisible) {
            const enterX = direction === 'right' ? 35 : -35;
            gsap.set(card, { x: `${enterX}rem`, y: `${y * hMult}rem`, rotation: direction === 'right' ? 25 : -25, scale: 0.5, opacity: 0 });
            gsap.to(card, { ...target, duration: 0.55, ease: 'power2.out', onComplete: onCardDone });
          } else {
            gsap.to(card, { ...target, duration: 0.48, ease: 'power2.out', onComplete: onCardDone });
          }
        } else {
          card.style.transform = `translate(${target.x}, ${target.y}) rotate(${target.rotation}deg) scale(${target.scale})`;
          card.style.opacity = '1';
          card.style.zIndex = target.zIndex;
          onCardDone();
        }
      } else if (wasVisible) {
        const exitX = direction === 'right' ? -35 : 35;
        if (typeof gsap !== 'undefined') {
          gsap.to(card, { x: `${exitX}rem`, opacity: 0, scale: 0.5, rotation: direction === 'right' ? -25 : 25, duration: 0.38, ease: 'power2.in', zIndex: 0 });
        } else {
          card.style.opacity = '0';
        }
      } else if (isFirstMount) {
        if (typeof gsap !== 'undefined') {
          gsap.set(card, { opacity: 0, scale: 0.3, x: 0, y: 0, zIndex: 0 });
        }
      }
    });

    prevVisible = new Set(visibleMap.keys());
    renderDots();
    bindHoverEvents();
  }

  function updateHoverLayout(hoveredSlot) {
    if (typeof gsap === 'undefined') return;

    const visibleMap = getVisibleMap(centerIndex);
    const visibleEntries = [];
    activeCards.forEach((el, i) => {
      const slot = visibleMap.get(i);
      if (slot !== undefined) visibleEntries.push({ el, slot });
    });
    visibleEntries.sort((a, b) => a.slot - b.slot);

    const mult = getResponsiveMultiplier(window.innerWidth);
    const hM = getHeightMultiplier(window.innerWidth);
    const centerSlot = visibleEntries.length >> 1;
    const slotCount = needsPagination ? MAX_VISIBLE : totalCards;
    const config = (slot) => getSlotConfig(slotCount, slot);

    visibleEntries.forEach(({ el, slot }) => {
      const base = config(slot);
      let targetX = base.x * mult;
      let targetY = base.y * hM;
      let targetRot = base.rot;
      let targetScale = base.scale;
      let delay = 0;

      if (hoveredSlot !== null) {
        const distance = Math.abs(slot - hoveredSlot);
        delay = distance * 0.02;

        if (slot === hoveredSlot) {
          targetY -= 2.5 * hM;
          targetScale *= 1.08;
        } else {
          const normalized = centerSlot > 0 ? (slot - centerSlot) / centerSlot : 0;
          const pushStrength = 8 * (1 - Math.abs(normalized)) * (1 + 0.2 * Math.max(0, 3 - distance));

          if (slot < hoveredSlot) {
            targetX -= pushStrength * mult;
            targetRot -= 3 / (distance + 1);
          } else {
            targetX += pushStrength * mult;
            targetRot += 3 / (distance + 1);
          }

          if (slot === visibleEntries.length - 1 && hoveredSlot < centerSlot) targetY -= 1 * hM;
          if (slot === 0 && hoveredSlot > centerSlot) targetY -= 1 * hM;
        }
      } else {
        delay = Math.abs(slot - centerSlot) * 0.02;
      }

      gsap.to(el, {
        x: `${targetX}rem`,
        y: `${targetY}rem`,
        rotation: targetRot,
        scale: targetScale,
        duration: 0.5,
        delay,
        ease: 'elastic.out(1,.75)',
        overwrite: 'auto',
      });
      gsap.set(el, { zIndex: hoveredSlot === slot ? 20 : base.zIndex });
    });
  }

  function bindHoverEvents() {
    const visibleMap = getVisibleMap(centerIndex);
    activeCards.forEach((card, i) => {
      const slot = visibleMap.get(i);
      card.onmouseenter = null;
      if (slot !== undefined) {
        card.onmouseenter = () => {
          if (isAnimating) return;
          if (leaveTimer) { clearTimeout(leaveTimer); leaveTimer = null; }
          if (activeHoverSlot !== slot) {
            activeHoverSlot = slot;
            updateHoverLayout(slot);
          }
        };
      }
    });
  }

  if (container) {
    container.addEventListener('mouseleave', () => {
      if (isAnimating) return;
      if (leaveTimer) clearTimeout(leaveTimer);
      leaveTimer = setTimeout(() => {
        activeHoverSlot = null;
        updateHoverLayout(null);
      }, 50);
    });
  }

  function cycle(dir) {
    if (isAnimating || !needsPagination) return;
    isAnimating = true;
    direction = dir;
    centerIndex = dir === 'right' 
      ? (centerIndex + 1) % totalCards 
      : (centerIndex - 1 + totalCards) % totalCards;
    updateCarousel();
  }

  // Prev / Next Button Clicks
  if (prevBtn) {
    prevBtn.addEventListener('click', (e) => {
      e.preventDefault();
      cycle('left');
    });
  }
  if (nextBtn) {
    nextBtn.addEventListener('click', (e) => {
      e.preventDefault();
      cycle('right');
    });
  }

  // Department Filters
  deptBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      deptBtns.forEach(b => {
        b.classList.remove('active');
        b.setAttribute('aria-selected', 'false');
      });
      btn.classList.add('active');
      btn.setAttribute('aria-selected', 'true');

      const filterDept = btn.getAttribute('data-dept');
      currentDept = filterDept;

      if (filterDept === 'all') {
        activeCards = [...allCards];
      } else {
        activeCards = allCards.filter(c => c.getAttribute('data-department') === filterDept);
      }

      totalCards = activeCards.length;
      needsPagination = totalCards > MAX_VISIBLE;
      centerIndex = needsPagination ? HALF : totalCards >> 1;
      direction = 'right';
      prevVisible.clear();
      updateCarousel(true);
    });
  });

  // Touch Swipe Support
  let touchStartX = 0;
  let touchEndX = 0;
  if (container) {
    container.addEventListener('touchstart', (e) => {
      touchStartX = e.changedTouches[0].screenX;
    }, { passive: true });
    
    container.addEventListener('touchend', (e) => {
      touchEndX = e.changedTouches[0].screenX;
      const diff = touchStartX - touchEndX;
      if (Math.abs(diff) > 45) {
        if (diff > 0) cycle('right');
        else cycle('left');
      }
    }, { passive: true });
  }

  // Keyboard navigation (sem getBoundingClientRect a cada tecla)
  let isServicesVisible = false;
  const servicesSec = document.getElementById('services');
  if (servicesSec && 'IntersectionObserver' in window) {
    const srvObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => { isServicesVisible = entry.isIntersecting; });
    }, { threshold: 0.05 });
    srvObserver.observe(servicesSec);
  } else {
    isServicesVisible = true;
  }

  window.addEventListener('keydown', (e) => {
    if (!isServicesVisible) return;
    if (e.key === 'ArrowLeft') cycle('left');
    else if (e.key === 'ArrowRight') cycle('right');
  });

  // Window Resize handling (com debounce para evitar spam de animações GSAP)
  let fanResizeTimer = null;
  window.addEventListener('resize', () => {
    clearTimeout(fanResizeTimer);
    fanResizeTimer = setTimeout(() => {
      if (!isAnimating) updateHoverLayout(activeHoverSlot);
    }, 180);
  }, { passive: true });

  // Initial Entrance Animation
  if (typeof ScrollTrigger !== 'undefined') {
    ScrollTrigger.create({
      trigger: '#services',
      start: 'top 75%',
      onEnter: () => {
        if (!hasEntered) updateCarousel(true);
      },
      once: true
    });
  } else {
    updateCarousel(true);
  }
}

function initTimeline() {
  if (typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined') return;
  
  const timelineItems = document.querySelectorAll('.timeline-item');
  const timelineLine = document.querySelector('.timeline-line');
  
  if (timelineLine) {
    // Animate the line growing
    gsap.fromTo(timelineLine, 
      { scaleY: 0 },
      {
        scaleY: 1,
        ease: 'none',
        scrollTrigger: {
          trigger: '.timeline',
          start: 'top 70%',
          end: 'bottom 30%',
          scrub: 1
        },
        transformOrigin: 'top center'
      }
    );
  }
  
  timelineItems.forEach((item, index) => {
    const direction = item.classList.contains('timeline-item--right') ? 50 : -50;
    
    gsap.from(item, {
      scrollTrigger: {
        trigger: item,
        start: 'top 80%',
        toggleActions: 'play none none none'
      },
      opacity: 0,
      x: direction,
      duration: 0.8,
      ease: 'power3.out'
    });
    
    // Animate the dot
    const dot = item.querySelector('.timeline-dot');
    if (dot) {
      ScrollTrigger.create({
        trigger: item,
        start: 'top 75%',
        onEnter: () => {
          dot.style.borderColor = '#D4AF37';
          dot.style.boxShadow = '0 0 20px rgba(212,175,55,0.4)';
          const num = dot.querySelector('.timeline-number');
          if (num) num.style.color = '#D4AF37';
        },
        once: true
      });
    }
  });
}

function initPortfolioFilter() {
  if (typeof gsap === 'undefined') return;
  const filterBtns = document.querySelectorAll('.filter-btn');
  const portfolioItems = document.querySelectorAll('.portfolio-item');
  const projModal = document.getElementById('portfolioProjectsModal');
  const projModalOverlay = document.getElementById('projModalOverlay');
  const projModalClose = document.getElementById('projModalClose');
  const projModalGrid = document.getElementById('projModalGrid');
  const projModalTitle = document.getElementById('projModalTitle');
  const projModalCategory = document.getElementById('projModalCategory');
  
  if (filterBtns.length === 0 || portfolioItems.length === 0) return;

  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      // Update active button
      filterBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      
      const filter = btn.dataset.filter;
      
      portfolioItems.forEach(item => {
        const category = item.dataset.category;
        if (filter === 'all' || category === filter) {
          gsap.to(item, {
            opacity: 1,
            scale: 1,
            duration: 0.4,
            ease: 'power2.out',
            onStart: () => { item.style.display = ''; }
          });
        } else {
          gsap.to(item, {
            opacity: 0,
            scale: 0.8,
            duration: 0.3,
            ease: 'power2.in',
            onComplete: () => { item.style.display = 'none'; }
          });
        }
      });
    });
  });

  function openProjectsModal(projectsData, title, category) {
    if (!projModal || !projModalGrid) return;
    
    if (projModalTitle && title) projModalTitle.textContent = title;
    if (projModalCategory && category) projModalCategory.textContent = category;
    
    projModalGrid.innerHTML = '';
    
    projectsData.forEach(proj => {
      const card = document.createElement('div');
      card.className = 'portfolio-modal-card';
      
      const techsHtml = proj.techs ? proj.techs.map(t => `<span>${t}</span>`).join('') : '';
      
      card.innerHTML = `
        <div class="portfolio-modal-card-img-wrap">
          <img src="${proj.img}" alt="${proj.title}" class="portfolio-modal-card-img" loading="lazy">
        </div>
        <div class="portfolio-modal-card-body">
          <div>
            <span class="portfolio-modal-card-tag">${proj.category || 'Projeto Online'}</span>
            <h3 class="portfolio-modal-card-title">${proj.title}</h3>
            <p class="portfolio-modal-card-desc">${proj.desc}</p>
            ${techsHtml ? `<div class="portfolio-modal-card-techs">${techsHtml}</div>` : ''}
          </div>
          <a href="${proj.url}" target="_blank" rel="noopener noreferrer" class="portfolio-modal-card-btn">
            Acessar Projeto ↗
          </a>
        </div>
      `;
      
      projModalGrid.appendChild(card);
    });
    
    projModal.classList.add('active');
    projModal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }

  function closeProjectsModal() {
    if (!projModal) return;
    projModal.classList.remove('active');
    projModal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  if (projModalClose) projModalClose.addEventListener('click', closeProjectsModal);
  if (projModalOverlay) projModalOverlay.addEventListener('click', closeProjectsModal);
  
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && projModal && projModal.classList.contains('active')) {
      closeProjectsModal();
    }
  });

  // Handle direct clicks on portfolio cards
  portfolioItems.forEach(item => {
    const multiData = item.dataset.multiProjects;
    const url = item.dataset.url;
    
    if (multiData) {
      item.style.cursor = 'pointer';
      
      const handleOpen = (e) => {
        try {
          const projects = JSON.parse(multiData);
          const title = item.querySelector('h3') ? item.querySelector('h3').textContent : 'Projetos Disponíveis';
          const cat = item.querySelector('.portfolio-category') ? item.querySelector('.portfolio-category').textContent : 'Portfólio';
          openProjectsModal(projects, title, cat);
        } catch (err) {
          console.error('Erro ao processar projetos:', err);
        }
      };
      
      item.addEventListener('click', handleOpen);
      
      const btn = item.querySelector('.btn-open-multi-projects');
      if (btn) {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          handleOpen(e);
        });
      }
    } else if (url) {
      item.style.cursor = 'pointer';
      item.addEventListener('click', (e) => {
        if (!e.target.closest('a')) {
          window.open(url, '_blank', 'noopener,noreferrer');
        }
      });
    }
  });
}

function initTestimonialsCarousel() {
  const wrapper = document.querySelector('.testimonials-marquee-wrapper');
  const track = document.querySelector('.testimonials-marquee-track');
  const groups = document.querySelectorAll('.testimonials-marquee-group');
  
  if (!wrapper || groups.length === 0) return;

  // Touch drag support for mobile
  let isTouching = false;
  let startX = 0;
  let currentTranslate = 0;
  let prevTranslate = 0;
  let resumeTimeout;

  function pauseMarquee() {
    groups.forEach(g => {
      g.style.animationPlayState = 'paused';
      g.style.webkitAnimationPlayState = 'paused';
    });
  }

  function resumeMarquee() {
    clearTimeout(resumeTimeout);
    resumeTimeout = setTimeout(() => {
      groups.forEach(g => {
        g.style.animationPlayState = 'running';
        g.style.webkitAnimationPlayState = 'running';
      });
      // Smoothly return track to neutral
      if (track) {
        track.style.transition = 'transform 0.4s ease';
        track.style.transform = 'translateX(0px)';
        setTimeout(() => {
          if (track) track.style.transition = '';
        }, 400);
      }
    }, 1200);
  }

  wrapper.addEventListener('touchstart', (e) => {
    isTouching = true;
    startX = e.touches[0].clientX;
    pauseMarquee();
  }, { passive: true });

  wrapper.addEventListener('touchmove', (e) => {
    if (!isTouching || !track) return;
    const currentX = e.touches[0].clientX;
    const diffX = currentX - startX;
    // Allow responsive nudge with finger
    track.style.transform = `translateX(${diffX * 0.75}px)`;
  }, { passive: true });

  wrapper.addEventListener('touchend', () => {
    isTouching = false;
    resumeMarquee();
  }, { passive: true });

  wrapper.addEventListener('touchcancel', () => {
    isTouching = false;
    resumeMarquee();
  }, { passive: true });

  // Ensure marquee is running on load & pause when off-screen to save GPU
  let isMarqueeInView = true;
  groups.forEach(g => {
    g.style.animationPlayState = 'running';
    g.style.webkitAnimationPlayState = 'running';
  });

  if ('IntersectionObserver' in window) {
    const marqueeObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        isMarqueeInView = entry.isIntersecting;
        if (isTouching) return;
        const state = isMarqueeInView ? 'running' : 'paused';
        groups.forEach(g => {
          g.style.animationPlayState = state;
          g.style.webkitAnimationPlayState = state;
        });
      });
    }, { rootMargin: '150px 0px' });
    marqueeObserver.observe(wrapper);
  }
}

function initFAQ() {
  const faqItems = document.querySelectorAll('.faq-item');
  
  faqItems.forEach(item => {
    const question = item.querySelector('.faq-question');
    const answer = item.querySelector('.faq-answer');
    if (!question || !answer) return;

    question.addEventListener('click', () => {
      const isActive = item.classList.contains('active');
      
      // Close all others
      faqItems.forEach(other => {
        if (other !== item) {
          other.classList.remove('active');
          const otherAnswer = other.querySelector('.faq-answer');
          if (otherAnswer) otherAnswer.style.maxHeight = '0';
          const otherQuestion = other.querySelector('.faq-question');
          if (otherQuestion) otherQuestion.setAttribute('aria-expanded', 'false');
        }
      });
      
      // Toggle current
      if (isActive) {
        item.classList.remove('active');
        answer.style.maxHeight = '0';
        question.setAttribute('aria-expanded', 'false');
      } else {
        item.classList.add('active');
        answer.style.maxHeight = answer.scrollHeight + 'px';
        question.setAttribute('aria-expanded', 'true');
      }
    });
  });
}

function initModal() {
  const modal = document.getElementById('quoteModal');
  const modalOverlay = document.getElementById('modalOverlay');
  const modalClose = document.getElementById('modalClose');
  const successClose = document.getElementById('successClose');
  if (!modal) return;
  
  // Open modal triggers
  const openTriggers = document.querySelectorAll('#btnQuote, #btnQuoteMobile, #btnQuoteCTA, .hero-buttons .btn-primary');
  
  function openModal() {
    modal.classList.add('active');
    document.body.classList.add('overflow-hidden');
    if (window.__lenis) window.__lenis.stop();
  }
  
  function closeModal() {
    modal.classList.remove('active');
    document.body.classList.remove('overflow-hidden');
    if (window.__lenis) window.__lenis.start();
    // Reset form after close
    setTimeout(() => {
      const form = document.getElementById('quoteForm');
      const success = document.getElementById('formSuccess');
      if (form) { form.reset(); form.classList.remove('hidden'); }
      if (success) success.classList.remove('active');
      // Clear error states
      document.querySelectorAll('.form-group.error').forEach(g => g.classList.remove('error'));
      document.querySelectorAll('.error-message').forEach(m => m.remove());
    }, 300);
  }
  
  openTriggers.forEach(trigger => {
    trigger.addEventListener('click', (e) => {
      e.preventDefault();
      openModal();
    });
  });
  
  if (modalClose) modalClose.addEventListener('click', closeModal);
  if (modalOverlay) modalOverlay.addEventListener('click', closeModal);
  if (successClose) successClose.addEventListener('click', closeModal);
  
  // Close on Escape key
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal.classList.contains('active')) {
      closeModal();
    }
  });
}

function initServicePicker() {
  const grid = document.getElementById('servicePickerGrid');
  const hiddenService = document.getElementById('formService');
  const hiddenBudget = document.getElementById('formBudget');
  const summary = document.getElementById('serviceSummary');
  const tabs = document.querySelectorAll('.sp-tab');
  const form = document.getElementById('quoteForm');
  if (!grid || !hiddenService) return;

  // Preços de referência ("a partir de") em Kwanzas angolanos
  const SERVICES = {
    design: [
      { name: 'Logotipos', desc: 'Marca única e memorável', price: 50000 },
      { name: 'Identidade visual', desc: 'Manual de marca completo', price: 150000 },
      { name: 'Flyers', desc: 'Impressos e digitais', price: 50000 },
      { name: 'Cartões de visita', desc: 'Design premium', price: 50000 },
      { name: 'Catálogos', desc: 'Produtos e serviços', price: 120000 },
      { name: 'Sacolas personalizadas', desc: 'Embalagem com a sua marca', price: 80000 },
      { name: 'Banners', desc: 'Lonas, roll-ups e digital', price: 60000 },
      { name: 'Convites digitais', desc: 'Eventos e cerimónias', price: 50000 },
      { name: 'Timbragem', desc: 'Papelaria corporativa', price: 70000 },
    ],
    tech: [
      { name: 'Landing pages', desc: 'Páginas de alta conversão', price: 150000 },
      { name: 'Automação WhatsApp', desc: 'Atendimento com IA 24/7', price: 200000 },
      { name: 'Websites empresariais', desc: 'Presença digital profissional', price: 250000 },
      { name: 'Lojas virtuais', desc: 'E-commerce completo', price: 350000 },
      { name: 'Sistemas de gestão', desc: 'ERP, stock e faturação', price: 400000 },
      { name: 'Aplicativos', desc: 'Android e iOS', price: 450000 },
      { name: 'Softwares empresariais', desc: 'Soluções à medida', price: 450000 },
    ],
    av: [
      { name: 'Edição profissional', desc: 'Pós-produção de vídeo', price: 70000 },
      { name: 'Defesas académicas', desc: 'Filmagem e fotografia', price: 80000 },
      { name: 'Fotografia', desc: 'Sessões e eventos', price: 100000 },
      { name: 'Filmagem de eventos', desc: 'Cobertura completa', price: 150000 },
      { name: 'Vídeos promocionais', desc: 'Publicidade e redes sociais', price: 200000 },
      { name: 'Casamentos', desc: 'Foto e vídeo cinematográfico', price: 300000 },
    ],
    other: [
      { name: 'Consultoria Geral', desc: 'Estratégia digital e de marca', price: 50000 },
      { name: 'Pacote Completo / Vários Serviços', desc: 'Marca + website + conteúdo', price: 450000, featured: true },
    ],
  };

  const formatKz = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ' Kz';
  let currentDept = 'design';

  function render(dept) {
    currentDept = dept;
    grid.innerHTML = '';
    SERVICES[dept].forEach((s, i) => {
      const id = `sp-${dept}-${i}`;
      const label = document.createElement('label');
      label.className = 'sp-option' + (s.featured ? ' sp-option--featured' : '');
      label.setAttribute('for', id);
      label.innerHTML = `
        <input type="radio" name="serviceOption" id="${id}" value="${s.name}" data-price="${s.price}">
        <span class="sp-card">
          ${s.featured ? '<span class="sp-badge">Mais completo</span>' : ''}
          <span class="sp-check" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
          </span>
          <span class="sp-name">${s.name}</span>
          <span class="sp-desc">${s.desc}</span>
          <span class="sp-price"><small>a partir de</small> ${formatKz(s.price)}</span>
        </span>`;
      const input = label.querySelector('input');
      if (hiddenService.value === s.name) input.checked = true;
      input.addEventListener('change', () => select(s));
      grid.appendChild(label);
    });
  }

  function select(s) {
    hiddenService.value = s.name;
    const group = hiddenService.closest('.form-group');
    if (group) {
      group.classList.remove('error');
      group.querySelectorAll('.error-message').forEach(m => m.remove());
    }
    summary.classList.add('has-value');
    summary.innerHTML = `
      <span class="sp-summary-label">Selecionado</span>
      <span class="sp-summary-name">${s.name}</span>
      <span class="sp-summary-price">a partir de <strong>${formatKz(s.price)}</strong></span>`;

    // Sugerir automaticamente a faixa de orçamento (se o cliente ainda não escolheu)
    if (hiddenBudget && !hiddenBudget.dataset.userChosen) {
      let value;
      if (s.price < 100000) value = '50.000 Kz - 100.000 Kz';
      else if (s.price < 200000) value = '100.000 Kz - 200.000 Kz';
      else if (s.price < 300000) value = '200.000 Kz - 300.000 Kz';
      else value = '300.000 Kz - 450.000 Kz';
      const radio = document.querySelector(`input[name="budgetOption"][value="${value}"]`);
      if (radio) { radio.checked = true; hiddenBudget.value = value; }
    }
  }

  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      tabs.forEach(t => { t.classList.remove('active'); t.setAttribute('aria-selected', 'false'); });
      tab.classList.add('active');
      tab.setAttribute('aria-selected', 'true');
      render(tab.dataset.dept);
    });
  });

  // Orçamento
  document.querySelectorAll('input[name="budgetOption"]').forEach(radio => {
    radio.addEventListener('change', () => {
      if (!hiddenBudget) return;
      hiddenBudget.value = radio.value;
      hiddenBudget.dataset.userChosen = '1';
    });
  });

  // Limpar o seletor quando o formulário é reiniciado (ao fechar o modal)
  if (form) {
    form.addEventListener('reset', () => {
      setTimeout(() => {
        hiddenService.value = '';
        if (hiddenBudget) { hiddenBudget.value = ''; delete hiddenBudget.dataset.userChosen; }
        summary.classList.remove('has-value');
        summary.innerHTML = '<span class="sp-summary-empty">Nenhum serviço selecionado</span>';
        tabs.forEach((t, i) => {
          t.classList.toggle('active', i === 0);
          t.setAttribute('aria-selected', i === 0 ? 'true' : 'false');
        });
        render('design');
      }, 0);
    });
  }

  // Quando o utilizador clica em "Solicitar Orçamento" num cartão de serviço,
  // abrir o modal já com esse serviço pré-selecionado.
  document.querySelectorAll('.service-card .service-link').forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const card = link.closest('.service-card');
      const titleEl = card ? card.querySelector('.service-title') : null;
      const modal = document.getElementById('quoteModal');
      if (modal) {
        modal.classList.add('active');
        document.body.classList.add('overflow-hidden');
        if (window.__lenis) window.__lenis.stop();
      }
      if (!titleEl) return;
      const targetName = titleEl.textContent.trim().toLowerCase();
      for (const [dept, list] of Object.entries(SERVICES)) {
        const found = list.find(s => s.name.toLowerCase() === targetName);
        if (found) {
          tabs.forEach(t => {
            const active = t.dataset.dept === dept;
            t.classList.toggle('active', active);
            t.setAttribute('aria-selected', active ? 'true' : 'false');
          });
          render(dept);
          select(found);
          const radio = grid.querySelector(`input[value="${found.name}"]`);
          if (radio) radio.checked = true;
          break;
        }
      }
    });
  });

  render(currentDept);
}

function initFormValidation() {
  const form = document.getElementById('quoteForm');
  if (!form) return;
  
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    
    // Clear previous errors
    form.querySelectorAll('.form-group.error').forEach(g => g.classList.remove('error'));
    form.querySelectorAll('.error-message').forEach(m => m.remove());
    
    let isValid = true;
    
    // Validate required fields
    const name = document.getElementById('formName');
    const email = document.getElementById('formEmail');
    const service = document.getElementById('formService');
    
    if (name && !name.value.trim()) {
      showError(name, 'Por favor, insira seu nome.');
      isValid = false;
    }
    
    if (email) {
      if (!email.value.trim()) {
        showError(email, 'Por favor, insira seu email.');
        isValid = false;
      } else if (!isValidEmail(email.value)) {
        showError(email, 'Por favor, insira um email válido.');
        isValid = false;
      }
    }
    
    if (service && !service.value) {
      showError(service, 'Por favor, selecione um serviço.');
      isValid = false;
    }
    
    if (isValid) {
      // Simulate form submission
      const submitBtn = form.querySelector('.btn-submit');
      const originalBtnHTML = submitBtn ? submitBtn.innerHTML : '';
      if (submitBtn) {
        submitBtn.textContent = 'Enviando...';
        submitBtn.disabled = true;
      }
      
      setTimeout(() => {
        form.classList.add('hidden');
        const formSuccess = document.getElementById('formSuccess');
        if (formSuccess) formSuccess.classList.add('active');
        if (submitBtn) {
          submitBtn.innerHTML = originalBtnHTML;
          submitBtn.disabled = false;
        }
      }, 1500);
    }
  });
  
  function showError(input, message) {
    const group = input.closest('.form-group');
    if (!group) return;
    group.classList.add('error');
    const errorMsg = document.createElement('span');
    errorMsg.classList.add('error-message');
    errorMsg.textContent = message;
    group.appendChild(errorMsg);
  }
  
  function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  }
}

function initMagneticButtons() {
  if (typeof gsap === 'undefined') return;
  if (window.matchMedia('(hover: none)').matches) return;
  
  const magneticElements = document.querySelectorAll('.magnetic');
  
  magneticElements.forEach(el => {
    let rect = null;
    const xTo = gsap.quickTo(el, 'x', { duration: 0.25, ease: 'power2.out' });
    const yTo = gsap.quickTo(el, 'y', { duration: 0.25, ease: 'power2.out' });

    el.addEventListener('mouseenter', () => {
      rect = el.getBoundingClientRect();
    }, { passive: true });

    el.addEventListener('mousemove', (e) => {
      if (!rect) rect = el.getBoundingClientRect();
      const x = e.clientX - rect.left - rect.width / 2;
      const y = e.clientY - rect.top - rect.height / 2;
      xTo(x * 0.28);
      yTo(y * 0.28);
    }, { passive: true });
    
    el.addEventListener('mouseleave', () => {
      rect = null;
      xTo(0);
      yTo(0);
    }, { passive: true });
  });
}

function initDeviceParallax() {
  // PERFORMANCE: pausar o vídeo do Hero automaticamente quando sai do ecrã
  // para eliminar descodificação contínua de vídeo MP4 durante o scroll.
  const heroVideo = document.querySelector('.hero-video');
  if (heroVideo && 'IntersectionObserver' in window) {
    const videoObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          heroVideo.play().catch(() => {});
        } else {
          heroVideo.pause();
        }
      });
    }, { rootMargin: '150px 0px' });
    videoObserver.observe(heroVideo);
  }

  if (typeof gsap === 'undefined') return;
  // Skip parallax on touch/mobile devices for better performance
  if (window.matchMedia('(hover: none)').matches || window.innerWidth <= 768) return;
  const heroVisual = document.querySelector('.hero-visual');
  if (!heroVisual) return;
  
  const devices = heroVisual.querySelectorAll('.device');
  if (devices.length === 0) return;
  
  let rect = null;
  heroVisual.addEventListener('mouseenter', () => {
    rect = heroVisual.getBoundingClientRect();
  }, { passive: true });

  heroVisual.addEventListener('mousemove', (e) => {
    if (!rect) rect = heroVisual.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    
    devices.forEach((device, index) => {
      const depth = (index + 1) * 8;
      gsap.to(device, {
        rotationY: x * depth,
        rotationX: -y * depth,
        duration: 0.5,
        ease: 'power2.out',
        overwrite: 'auto'
      });
    });
  }, { passive: true });
  
  heroVisual.addEventListener('mouseleave', () => {
    rect = null;
    devices.forEach(device => {
      gsap.to(device, {
        rotationY: 0,
        rotationX: 0,
        duration: 1,
        ease: 'elastic.out(1, 0.5)',
        overwrite: 'auto'
      });
    });
  }, { passive: true });
}

function initContainerScroll() {
  if (typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined') return;

  const section = document.querySelector('.container-scroll-section');
  const card = document.querySelector('.container-scroll-card');
  const header = document.querySelector('.container-scroll-header');

  if (!section || !card) return;

  const isMobile = window.innerWidth <= 768;

  // 3D Scroll Transformation (scrub: true evita fila de interpolação com atraso)
  gsap.timeline({
    scrollTrigger: {
      trigger: section,
      start: 'top 85%',
      end: 'bottom 45%',
      scrub: true,
      fastScrollEnd: true,
    }
  })
  .fromTo(card,
    {
      rotateX: isMobile ? 10 : 18,
      scale: isMobile ? 0.92 : 0.95,
      y: isMobile ? 24 : 45,
      opacity: 0.85
    },
    {
      rotateX: 0,
      scale: 1,
      y: 0,
      opacity: 1,
      ease: 'none'
    },
    0
  )
  .fromTo(header,
    {
      y: 0,
      opacity: 0.92
    },
    {
      y: isMobile ? -12 : -25,
      opacity: 1,
      ease: 'none'
    },
    0
  );

  // Subtle interactive 3D tilt on desktop mouse move (quickTo + cache de rect)
  if (!isMobile && !window.matchMedia('(hover: none)').matches) {
    let cardRect = null;
    const rotYTo = gsap.quickTo(card, 'rotationY', { duration: 0.3, ease: 'power2.out' });
    const rotXTo = gsap.quickTo(card, 'rotationX', { duration: 0.3, ease: 'power2.out' });

    card.addEventListener('mouseenter', () => {
      cardRect = card.getBoundingClientRect();
    }, { passive: true });

    card.addEventListener('mousemove', (e) => {
      if (!cardRect) cardRect = card.getBoundingClientRect();
      const x = (e.clientX - cardRect.left) / cardRect.width - 0.5;
      const y = (e.clientY - cardRect.top) / cardRect.height - 0.5;
      rotYTo(x * 5);
      rotXTo(-y * 5);
    }, { passive: true });

    card.addEventListener('mouseleave', () => {
      cardRect = null;
      rotYTo(0);
      rotXTo(0);
    }, { passive: true });
  }
}

function initCurrentYear() {
  const yearSpan = document.getElementById('currentYear');
  if (yearSpan) {
    yearSpan.textContent = new Date().getFullYear();
  }
}

