// Motioncraft — Interactions & Effects
// - Background particles with subtle parallax
// - Smooth nav, mobile menu
// - Scroll reveals via IntersectionObserver
// - Video hover/tap play-pause
// - Support form submission to Google Apps Script endpoint

(function () {
  const clamp = (n, min, max) => Math.max(min, Math.min(max, n));

  // Year in footer
  const yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  // Mobile nav toggle
  const toggle = document.querySelector('.nav-toggle');
  const links = document.querySelector('.nav-links');
  if (toggle && links) {
    toggle.addEventListener('click', () => {
      const isOpen = links.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', String(isOpen));
    });
    links.querySelectorAll('a').forEach((a) =>
      a.addEventListener('click', () => {
        links.classList.remove('is-open');
        toggle.setAttribute('aria-expanded', 'false');
      })
    );
  }

  // Smooth scroll offset for fixed header
  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener('click', (e) => {
      const href = anchor.getAttribute('href');
      if (!href || href.length <= 1) return;
      const target = document.querySelector(href);
      if (!target) return;
      e.preventDefault();
      const headerH = document.querySelector('.site-header')?.clientHeight || 64;
      const y = target.getBoundingClientRect().top + window.scrollY - (headerH + 10);
      window.scrollTo({ top: y, behavior: 'smooth' });
    });
  });

  // Intersection Observer for reveal animations
  const revealEls = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && revealEls.length) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.15 }
    );
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('is-visible'));
  }

  // Background particles with parallax
  const canvas = document.getElementById('bg-canvas');
  const ctx = canvas ? canvas.getContext('2d') : null;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const particles = [];
  const NUM = 80; // modest amount for perf

  let mouseX = 0, mouseY = 0;
  let w = 0, h = 0;

  function resize() {
    if (!canvas || !ctx) return;
    w = canvas.clientWidth = window.innerWidth;
    h = canvas.clientHeight = window.innerHeight;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function initParticles() {
    particles.length = 0;
    for (let i = 0; i < NUM; i++) {
      particles.push({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.2,
        vy: (Math.random() - 0.5) * 0.2,
        r: Math.random() * 2 + 0.5,
        hue: Math.random() < 0.5 ? 175 : 270,
        alpha: Math.random() * 0.6 + 0.2,
      });
    }
  }

  function step() {
    if (!canvas || !ctx) return;
    ctx.clearRect(0, 0, w, h);
    // parallax offset
    const px = (mouseX / w - 0.5) * 10;
    const py = (mouseY / h - 0.5) * 10;
    for (const p of particles) {
      p.x += p.vx; p.y += p.vy;
      if (p.x < -10) p.x = w + 10; if (p.x > w + 10) p.x = -10;
      if (p.y < -10) p.y = h + 10; if (p.y > h + 10) p.y = -10;
      ctx.beginPath();
      ctx.fillStyle = `hsla(${p.hue}, 90%, 60%, ${p.alpha})`;
      ctx.shadowColor = `hsla(${p.hue}, 90%, 60%, ${p.alpha * 0.8})`;
      ctx.shadowBlur = 8;
      ctx.arc(p.x + px, p.y + py, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    requestAnimationFrame(step);
  }

  if (canvas && ctx) {
    resize();
    initParticles();
    requestAnimationFrame(step);
    window.addEventListener('resize', () => { resize(); initParticles(); });
    window.addEventListener('mousemove', (e) => { mouseX = e.clientX; mouseY = e.clientY; });
    window.addEventListener('touchmove', (e) => {
      if (e.touches && e.touches[0]) { mouseX = e.touches[0].clientX; mouseY = e.touches[0].clientY; }
    }, { passive: true });
  }

  // Showcase: video hover/tap controls
  document.querySelectorAll('.media--video').forEach((wrap) => {
    const video = wrap.querySelector('video');
    const toggleBtn = wrap.querySelector('.video-toggle');
    if (!video || !toggleBtn) return;

    const play = () => { video.play().catch(() => {}); toggleBtn.textContent = '⏸'; };
    const pause = () => { video.pause(); toggleBtn.textContent = '▶'; };

    wrap.addEventListener('mouseenter', play);
    wrap.addEventListener('mouseleave', pause);
    toggleBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (video.paused) play(); else pause();
    });
  });

  // Support Form submission → Google Apps Script
  // Replace GAS_ENDPOINT with your deployed web app URL.
  // How to update:
  // 1) In Google Apps Script, deploy a Web app and copy its URL.
  // 2) Set GAS_ENDPOINT below to that URL. Example: const GAS_ENDPOINT = 'https://script.google.com/macros/s/AKfycbx.../exec'
  // 3) The payload fields (name, email, message) must match your doPost handler.
  const GAS_ENDPOINT = 'https://script.google.com/macros/s/REPLACE_WITH_YOUR_DEPLOYMENT_ID/exec';

  const form = document.getElementById('support-form');
  const statusEl = document.getElementById('form-status');
  const submitBtn = document.getElementById('submitBtn');

  function setStatus(message, ok = true) {
    if (!statusEl) return;
    statusEl.textContent = message;
    statusEl.style.color = ok ? 'var(--primary)' : 'var(--danger)';
  }

  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      setStatus('Sending…');
      if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = 'Sending…'; }

      const fd = new FormData(form);
      const payload = {
        name: String(fd.get('name') || '').trim(),
        email: String(fd.get('email') || '').trim(),
        message: String(fd.get('message') || '').trim(),
      };

      // Basic client validation
      if (!payload.name || !payload.email || !payload.message) {
        setStatus('Please fill out all fields.', false);
        if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = 'Send Message'; }
        return;
      }

      try {
        const res = await fetch(GAS_ENDPOINT, {
          method: 'POST',
          mode: 'cors',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const data = await res.json().catch(() => ({ ok: false }));
        if (res.ok && data.ok) {
          setStatus('Thanks! We will be in touch shortly.');
          form.reset();
        } else {
          throw new Error('Submission failed');
        }
      } catch (err) {
        console.error(err);
        setStatus('There was a problem sending your message. Please try again.', false);
      } finally {
        if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = 'Send Message'; }
      }
    });
  }
})();


// Portfolio Website JavaScript
// Author: Jaskaran Bhusla
// Modern, corporate-style portfolio with futuristic AI theme

document.addEventListener('DOMContentLoaded', function() {
    // Initialize all functionality
    initNavigation();
    initScrollAnimations();
    initSkillBars();
    initContactForm();
    initParticles();
    initTypingEffect();
});

// Navigation functionality
function initNavigation() {
    const hamburger = document.querySelector('.hamburger');
    const navMenu = document.querySelector('.nav-menu');
    const navLinks = document.querySelectorAll('.nav-link');

    // Mobile menu toggle
    hamburger.addEventListener('click', function() {
        hamburger.classList.toggle('active');
        navMenu.classList.toggle('active');
    });

    // Close mobile menu when clicking on a link
    navLinks.forEach(link => {
        link.addEventListener('click', function() {
            hamburger.classList.remove('active');
            navMenu.classList.remove('active');
        });
    });

    // Navbar scroll effect
    window.addEventListener('scroll', function() {
        const navbar = document.querySelector('.navbar');
        if (window.scrollY > 100) {
            navbar.style.background = 'rgba(10, 10, 10, 0.98)';
            navbar.style.boxShadow = '0 2px 20px rgba(0, 212, 255, 0.1)';
        } else {
            navbar.style.background = 'rgba(10, 10, 10, 0.95)';
            navbar.style.boxShadow = 'none';
        }
    });

    // Active nav link highlighting
    window.addEventListener('scroll', function() {
        const sections = document.querySelectorAll('section');
        const navLinks = document.querySelectorAll('.nav-link');
        
        let current = '';
        sections.forEach(section => {
            const sectionTop = section.offsetTop;
            const sectionHeight = section.clientHeight;
            if (scrollY >= (sectionTop - 200)) {
                current = section.getAttribute('id');
            }
        });

        navLinks.forEach(link => {
            link.classList.remove('active');
            if (link.getAttribute('href') === '#' + current) {
                link.classList.add('active');
            }
        });
    });
}

// Smooth scrolling function
function scrollToSection(sectionId) {
    const section = document.getElementById(sectionId);
    if (section) {
        section.scrollIntoView({
            behavior: 'smooth',
            block: 'start'
        });
    }
}

// Scroll animations
function initScrollAnimations() {
    const observerOptions = {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    };

    const observer = new IntersectionObserver(function(entries) {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('fade-in-up');
                
                // Trigger skill bar animations when skills section is visible
                if (entry.target.classList.contains('skills')) {
                    animateSkillBars();
                }
                
                // Trigger counter animations when about section is visible
                if (entry.target.classList.contains('about')) {
                    animateCounters();
                }
            }
        });
    }, observerOptions);

    // Observe all sections
    const sections = document.querySelectorAll('section');
    sections.forEach(section => {
        observer.observe(section);
    });

    // Observe individual cards and items
    const animatedElements = document.querySelectorAll(
        '.education-card, .experience-card, .skill-item, .tech-skill-item, .certificate-item'
    );
    animatedElements.forEach(element => {
        observer.observe(element);
    });
}

// Skill bars animation
function initSkillBars() {
    const skillBars = document.querySelectorAll('.progress-bar');
    skillBars.forEach(bar => {
        const progress = bar.getAttribute('data-progress');
        bar.style.width = '0%';
    });
}

function animateSkillBars() {
    const skillBars = document.querySelectorAll('.progress-bar');
    skillBars.forEach((bar, index) => {
        const progress = bar.getAttribute('data-progress');
        setTimeout(() => {
            bar.style.width = progress + '%';
        }, index * 200);
    });
}

// Counter animation
function animateCounters() {
    const counters = document.querySelectorAll('.stat-number');
    counters.forEach(counter => {
        const target = counter.textContent;
        if (!isNaN(target)) {
            const increment = target / 100;
            let current = 0;
            
            const timer = setInterval(() => {
                current += increment;
                if (current >= target) {
                    counter.textContent = target;
                    clearInterval(timer);
                } else {
                    counter.textContent = Math.floor(current);
                }
            }, 20);
        }
    });
}

// Contact form validation and handling
function initContactForm() {
    const form = document.getElementById('contactForm');
    const nameInput = document.getElementById('name');
    const emailInput = document.getElementById('email');
    const messageInput = document.getElementById('message');

    // Real-time validation
    nameInput.addEventListener('blur', () => validateName());
    emailInput.addEventListener('blur', () => validateEmail());
    messageInput.addEventListener('blur', () => validateMessage());

    // Form submission
    form.addEventListener('submit', function(e) {
        e.preventDefault();
        
        const isNameValid = validateName();
        const isEmailValid = validateEmail();
        const isMessageValid = validateMessage();

        if (isNameValid && isEmailValid && isMessageValid) {
            // Simulate form submission
            showSuccessMessage();
            form.reset();
        }
    });

    function validateName() {
        const name = nameInput.value.trim();
        const nameError = document.getElementById('nameError');
        
        if (name.length < 2) {
            nameError.textContent = 'Name must be at least 2 characters long';
            nameInput.style.borderColor = '#ff4757';
            return false;
        } else {
            nameError.textContent = '';
            nameInput.style.borderColor = 'var(--neon-blue)';
            return true;
        }
    }

    function validateEmail() {
        const email = emailInput.value.trim();
        const emailError = document.getElementById('emailError');
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        
        if (!emailRegex.test(email)) {
            emailError.textContent = 'Please enter a valid email address';
            emailInput.style.borderColor = '#ff4757';
            return false;
        } else {
            emailError.textContent = '';
            emailInput.style.borderColor = 'var(--neon-blue)';
            return true;
        }
    }

    function validateMessage() {
        const message = messageInput.value.trim();
        const messageError = document.getElementById('messageError');
        
        if (message.length < 10) {
            messageError.textContent = 'Message must be at least 10 characters long';
            messageInput.style.borderColor = '#ff4757';
            return false;
        } else {
            messageError.textContent = '';
            messageInput.style.borderColor = 'var(--neon-blue)';
            return true;
        }
    }

    function showSuccessMessage() {
        const submitBtn = document.querySelector('.submit-btn');
        const originalText = submitBtn.innerHTML;
        
        submitBtn.innerHTML = '<i class="fas fa-check"></i> <span>Message Sent!</span>';
        submitBtn.style.background = 'linear-gradient(45deg, #2ecc71, #27ae60)';
        
        setTimeout(() => {
            submitBtn.innerHTML = originalText;
            submitBtn.style.background = 'var(--gradient-neon)';
        }, 3000);
    }
}

// Particle animation for hero section
function initParticles() {
    const heroVisual = document.querySelector('.hero-visual');
    
    // Create additional floating particles
    for (let i = 0; i < 5; i++) {
        const particle = document.createElement('div');
        particle.className = 'floating-particle';
        particle.style.cssText = `
            position: absolute;
            width: 3px;
            height: 3px;
            background: var(--neon-cyan);
            border-radius: 50%;
            animation: float ${3 + Math.random() * 2}s ease-in-out infinite;
            animation-delay: ${Math.random() * 2}s;
            top: ${Math.random() * 100}%;
            left: ${Math.random() * 100}%;
            box-shadow: 0 0 10px var(--neon-cyan);
        `;
        heroVisual.appendChild(particle);
    }
}

// Typing effect for hero tagline
function initTypingEffect() {
    const tagline = document.querySelector('.hero-tagline');
    const text = tagline.textContent;
    tagline.textContent = '';
    
    let i = 0;
    const typeWriter = () => {
        if (i < text.length) {
            tagline.textContent += text.charAt(i);
            i++;
            setTimeout(typeWriter, 50);
        }
    };
    
    // Start typing effect after a delay
    setTimeout(typeWriter, 1000);
}

// Certificate functions
function openCertificate(url) {
    if (url && url !== '#') {
        window.open(url, '_blank');
    } else {
        // Show placeholder message
        showNotification('Certificate link will be added soon!', 'info');
    }
}

// CV download function
function downloadCV() {
    const downloadBtn = document.querySelector('.cv-download-btn');
    const originalText = downloadBtn.innerHTML;

    // Show preparing animation
    downloadBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> <span>Preparing Download...</span>';

    setTimeout(() => {
        // Restore button text
        downloadBtn.innerHTML = originalText;

        // Create a hidden link and trigger download
        const link = document.createElement('a');
        link.href = 'Jaskaran-bhusla-resume(5).docx'; // <-- Replace with your actual CV file path (relative or absolute URL)
        link.download = 'Jaskaran-bhusla-resume.docx'; // <-- File name for download
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        // Notification
        showNotification('Your CV has been downloaded successfully!', 'success');
    }, 2000);
}

// Notification system
function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.style.cssText = `
        position: fixed;
        top: 100px;
        right: 20px;
        background: var(--accent-bg);
        color: var(--primary-text);
        padding: 1rem 1.5rem;
        border-radius: var(--border-radius);
        border: 1px solid var(--neon-blue);
        box-shadow: var(--shadow-glow);
        z-index: 10000;
        transform: translateX(400px);
        transition: transform 0.3s ease;
        max-width: 300px;
    `;
    
    if (type === 'success') {
        notification.style.borderColor = '#2ecc71';
        notification.style.boxShadow = '0 0 20px rgba(46, 204, 113, 0.3)';
    } else if (type === 'error') {
        notification.style.borderColor = '#ff4757';
        notification.style.boxShadow = '0 0 20px rgba(255, 71, 87, 0.3)';
    }
    
    notification.innerHTML = `
        <div style="display: flex; align-items: center; gap: 0.5rem;">
            <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-circle' : 'info-circle'}"></i>
            <span>${message}</span>
        </div>
    `;
    
    document.body.appendChild(notification);
    
    // Animate in
    setTimeout(() => {
        notification.style.transform = 'translateX(0)';
    }, 100);
    
    // Auto remove after 4 seconds
    setTimeout(() => {
        notification.style.transform = 'translateX(400px)';
        setTimeout(() => {
            document.body.removeChild(notification);
        }, 300);
    }, 4000);
}

// Smooth scroll for navigation links
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
        e.preventDefault();
        const target = document.querySelector(this.getAttribute('href'));
        if (target) {
            target.scrollIntoView({
                behavior: 'smooth',
                block: 'start'
            });
        }
    });
});

// Add loading animation
window.addEventListener('load', function() {
    document.body.classList.add('loaded');
    
    // Animate hero elements
    const heroTitle = document.querySelector('.hero-title');
    const heroTagline = document.querySelector('.hero-tagline');
    const heroSubtitle = document.querySelector('.hero-subtitle');
    const ctaButton = document.querySelector('.cta-button');
    
    setTimeout(() => heroTitle.classList.add('fade-in-up'), 200);
    setTimeout(() => heroTagline.classList.add('fade-in-up'), 400);
    setTimeout(() => heroSubtitle.classList.add('fade-in-up'), 600);
    setTimeout(() => ctaButton.classList.add('fade-in-up'), 800);
});

// Performance optimization: Throttle scroll events
function throttle(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// Apply throttling to scroll events
const throttledScrollHandler = throttle(function() {
    // Handle scroll events here if needed
}, 16); // ~60fps

window.addEventListener('scroll', throttledScrollHandler);

// Add custom cursor effect (optional enhancement)
function initCustomCursor() {
    const cursor = document.createElement('div');
    cursor.className = 'custom-cursor';
    cursor.style.cssText = `
        position: fixed;
        width: 20px;
        height: 20px;
        background: radial-gradient(circle, var(--neon-blue), transparent);
        border-radius: 50%;
        pointer-events: none;
        z-index: 9999;
        mix-blend-mode: difference;
        transition: transform 0.1s ease;
    `;
    document.body.appendChild(cursor);
    
    document.addEventListener('mousemove', (e) => {
        cursor.style.left = e.clientX - 10 + 'px';
        cursor.style.top = e.clientY - 10 + 'px';
    });
    
    // Scale cursor on hover over interactive elements
    const interactiveElements = document.querySelectorAll('button, a, .skill-item, .certificate-item');
    interactiveElements.forEach(element => {
        element.addEventListener('mouseenter', () => {
            cursor.style.transform = 'scale(2)';
        });
        element.addEventListener('mouseleave', () => {
            cursor.style.transform = 'scale(1)';
        });
    });
}

// Initialize custom cursor on desktop only
if (window.innerWidth > 768) {
    initCustomCursor();
}

// Add keyboard navigation support
document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') {
        // Close mobile menu if open
        const hamburger = document.querySelector('.hamburger');
        const navMenu = document.querySelector('.nav-menu');
        if (navMenu.classList.contains('active')) {
            hamburger.classList.remove('active');
            navMenu.classList.remove('active');
        }
    }
});

// Console message for developers
console.log(`
🚀 Jaskaran Bhusla's Portfolio
🤖 AI is the future, the Future is here
💻 Built with HTML, CSS, and JavaScript
🎨 Futuristic design with modern animations
📱 Fully responsive and accessible

Interested in the code? Check out the source!
`);
