
(function initNavbar() {
  const navbar    = document.getElementById('navbar');
  const hamburger = document.getElementById('hamburger');
  const navLinks  = document.getElementById('navLinks');


  window.addEventListener('scroll', () => {
    navbar.classList.toggle('scrolled', window.scrollY > 10);
  }, { passive: true });


  if (hamburger && navLinks) {
    hamburger.addEventListener('click', () => {
      const isOpen = navLinks.classList.toggle('open');
      hamburger.setAttribute('aria-expanded', isOpen);
    });

   
    navLinks.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', () => {
        navLinks.classList.remove('open');
        hamburger.setAttribute('aria-expanded', false);
      });
    });

   
    document.addEventListener('click', (e) => {
      if (!navbar.contains(e.target)) {
        navLinks.classList.remove('open');
        hamburger.setAttribute('aria-expanded', false);
      }
    });
  }
})();



(function initSmoothScroll() {
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', (e) => {
      const target = document.querySelector(anchor.getAttribute('href'));
      if (target) {
        e.preventDefault();
        const navHeight = document.getElementById('navbar')?.offsetHeight || 68;
        const top = target.getBoundingClientRect().top + window.scrollY - navHeight - 16;
        window.scrollTo({ top, behavior: 'smooth' });
      }
    });
  });
})();


,
(function initScrollAnimations() {
  const targets = document.querySelectorAll(
    '.feature-card, .perfil-card, .tech-card, .step'
  );


  targets.forEach((el, i) => {
    el.style.opacity    = '0';
    el.style.transform  = 'translateY(24px)';
    el.style.transition = `opacity .5s ease ${i * 60}ms, transform .5s ease ${i * 60}ms`;
  });

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.style.opacity   = '1';
        entry.target.style.transform = 'translateY(0)';
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });

  targets.forEach(el => observer.observe(el));
})();



(function initAgendaPreview() {
  const items = document.querySelectorAll('.agenda-item');
  if (!items.length) return;

  const now   = new Date();
  const hour  = now.getHours();
  const times = [8, 12, 14, 20];

  items.forEach((item, i) => {
    item.classList.remove('done', 'active');

    if (hour > times[i]) {
      item.classList.add('done');
      item.querySelector('.pending')?.classList.remove('pending');
    } else if (hour === times[i] || (i > 0 && hour > times[i - 1] && hour < times[i])) {
      item.classList.add('active');
    }
  });
})();



(function initButtonFeedback() {

  document.querySelectorAll('a[href="#"]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const original = btn.textContent;

      // Só dá feedback nos botões principais
      if (btn.classList.contains('btn-primary') || btn.classList.contains('btn-outline-white')) {
        btn.textContent  = '⏳ Em breve...';
        btn.style.opacity = '0.8';
        setTimeout(() => {
          btn.textContent  = original;
          btn.style.opacity = '';
        }, 2000);
      }
    });
  });
})();



(function initActiveLink() {
  const sections = document.querySelectorAll('section[id]');
  const links    = document.querySelectorAll('.nav-links a[href^="#"]');

  function updateActive() {
    const navH   = document.getElementById('navbar')?.offsetHeight || 68;
    const scroll = window.scrollY + navH + 40;

    let current = '';
    sections.forEach(sec => {
      if (sec.offsetTop <= scroll) current = sec.id;
    });

    links.forEach(link => {
      link.style.color = '';
      link.style.fontWeight = '';
      if (link.getAttribute('href') === `#${current}`) {
        link.style.color      = 'var(--blue-deep)';
        link.style.fontWeight = '700';
      }
    });
  }

  window.addEventListener('scroll', updateActive, { passive: true });
  updateActive();
})();


(function initClickTracking() {
  document.querySelectorAll('[data-track]').forEach(el => {
    el.addEventListener('click', () => {
      console.info('[CuidaMaí Analytics]', el.dataset.track);
    });
  });
})();