/**
 * APIS-IX BIONIC POLLINATOR - CANVAS ENGINE & LERP SCROLL CONTROLLER
 */

(function () {
  'use strict';

  // Configuration Constants
  const TOTAL_FRAMES = 240;
  const LERP_FACTOR = 0.15; // Smooth 60fps LERP rate
  const FRAME_DIR = 'assets/image_sequence/';

  // DOM Elements
  const canvas = document.getElementById('bg-canvas');
  const ctx = canvas ? canvas.getContext('2d') : null;
  const loader = document.getElementById('loader');
  const loaderText = document.getElementById('loader-text');
  const loaderBar = document.getElementById('loader-bar');
  const progressBar = document.getElementById('progress-bar');
  const scrollCue = document.getElementById('scroll-cue');
  const navLinks = document.querySelectorAll('.nav-link');

  // Animation State
  const images = [];
  let loadedCount = 0;
  let currentFrame = 0;
  let targetFrame = 0;
  let isLoaded = false;
  let animationFrameId = null;

  /**
   * Helper: Pad number with leading zeroes (e.g. 1 -> "001")
   */
  function padZero(num, size) {
    let s = num + '';
    while (s.length < size) s = '0' + s;
    return s;
  }

  /**
   * Set up canvas resolution based on device pixel ratio
   */
  function resizeCanvas() {
    if (!canvas || !ctx) return;
    const dpr = Math.max(window.devicePixelRatio || 1, 1);
    canvas.width = window.innerWidth * dpr;
    canvas.height = window.innerHeight * dpr;
    
    // Immediate re-render on resize if initial frame is available
    const frameIndex = Math.min(Math.max(Math.round(currentFrame), 0), TOTAL_FRAMES - 1);
    if (images[frameIndex] && images[frameIndex].complete && images[frameIndex].naturalWidth > 0) {
      renderFrame(frameIndex);
    }
  }

  /**
   * Draw image frame to canvas with proportional scaled-contain fitting logic
   */
  function renderFrame(index) {
    if (!ctx || !canvas) return;
    const img = images[index];
    if (!img || !img.complete || img.naturalWidth === 0) return;

    const imgWidth = img.naturalWidth || img.width;
    const imgHeight = img.naturalHeight || img.height;

    const imgRatio = imgWidth / imgHeight;
    const canvasRatio = canvas.width / canvas.height;

    // Scale factor to make 3D bee very big (115% cover fit)
    const scaleFactor = 1.15;

    let drawWidth, drawHeight;

    if (canvasRatio > imgRatio) {
      drawWidth = canvas.width * scaleFactor;
      drawHeight = drawWidth / imgRatio;
    } else {
      drawHeight = canvas.height * scaleFactor;
      drawWidth = drawHeight * imgRatio;
    }

    const offsetX = (canvas.width - drawWidth) / 2;
    const offsetY = (canvas.height - drawHeight) / 2;

    ctx.fillStyle = '#dfac38';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.drawImage(img, offsetX, offsetY, drawWidth, drawHeight);
  }

  /**
   * Calculate scroll position and map to target frame index
   */
  function updateScrollTarget() {
    const scrollY = window.scrollY || window.pageYOffset || 0;
    const maxScroll = Math.max(
      document.documentElement.scrollHeight - window.innerHeight,
      1
    );
    const scrollFraction = Math.min(Math.max(scrollY / maxScroll, 0), 1);

    // Update top progress bar width
    if (progressBar) {
      progressBar.style.width = `${(scrollFraction * 100).toFixed(1)}%`;
    }

    // Map scroll fraction to 0..239 frame index
    targetFrame = scrollFraction * (TOTAL_FRAMES - 1);

    // Fade scroll cue after initial scroll
    if (scrollCue) {
      scrollCue.style.opacity = scrollY > 100 ? '0' : '1';
    }

    // Update active nav link highlighting based on scroll position
    updateActiveNav();
  }

  /**
   * Highlight active navbar item based on section viewport position
   */
  function updateActiveNav() {
    const sections = document.querySelectorAll('section');
    const scrollPosition = window.scrollY + window.innerHeight / 3;

    sections.forEach((section) => {
      const sectionTop = section.offsetTop;
      const sectionHeight = section.offsetHeight;
      const sectionId = section.getAttribute('id');

      if (scrollPosition >= sectionTop && scrollPosition < sectionTop + sectionHeight) {
        navLinks.forEach((link) => {
          link.classList.remove('active');
          if (link.getAttribute('data-section') === sectionId) {
            link.classList.add('active');
          }
        });
      }
    });
  }

  /**
   * Main 60fps RAF Loop with LERP interpolation
   */
  function tick() {
    // Linear Interpolation: currentFrame moves toward targetFrame smoothly
    const diff = targetFrame - currentFrame;

    if (Math.abs(diff) > 0.001) {
      currentFrame += diff * LERP_FACTOR;
    } else {
      currentFrame = targetFrame;
    }

    const frameToRender = Math.min(
      Math.max(Math.round(currentFrame), 0),
      TOTAL_FRAMES - 1
    );

    renderFrame(frameToRender);
    animationFrameId = requestAnimationFrame(tick);
  }

  /**
   * Asynchronous Frame Image Preloader Engine
   */
  function preloadImages() {
    let frameZeroLoaded = false;

    for (let i = 1; i <= TOTAL_FRAMES; i++) {
      const img = new Image();
      const frameNum = padZero(i, 3);
      const primaryPath = `${FRAME_DIR}ezgif-frame-${frameNum}.png`;
      const fallbackPath = `${FRAME_DIR}ezgif-frame-${frameNum}.jpg`;

      img.src = primaryPath;

      img.onerror = () => {
        // Fallback to .jpg if .png fails to load
        if (img.src !== fallbackPath) {
          img.src = fallbackPath;
        }
      };

      img.onload = () => {
        loadedCount++;
        const percent = Math.floor((loadedCount / TOTAL_FRAMES) * 100);

        if (loaderText) {
          loaderText.textContent = `LOADING TELEMETRY ${percent}%`;
        }
        if (loaderBar) {
          loaderBar.style.width = `${percent}%`;
        }

        // IMMEDIATE RENDER: Draw frame 0 as soon as it's ready so canvas isn't blank
        if (i === 1 && !frameZeroLoaded) {
          frameZeroLoaded = true;
          renderFrame(0);
        }

        // All frames loaded
        if (loadedCount >= TOTAL_FRAMES) {
          onAllLoaded();
        }
      };

      images.push(img);
    }
  }

  /**
   * Called when frame preloader completes
   */
  function onAllLoaded() {
    if (isLoaded) return;
    isLoaded = true;

    // Fade out preloader overlay
    if (loader) {
      loader.classList.add('hidden');
      setTimeout(() => {
        loader.style.display = 'none';
      }, 700);
    }

    // Calculate initial target and start 60fps RAF engine
    updateScrollTarget();
    tick();
  }

  /**
   * Initialize Engine
   */
  function init() {
    window.addEventListener('resize', resizeCanvas);
    window.addEventListener('scroll', updateScrollTarget, { passive: true });

    // Initial setup
    resizeCanvas();
    preloadImages();

    // Safety timeout: if loading takes longer than 4s, force reveal
    setTimeout(() => {
      if (!isLoaded) {
        onAllLoaded();
      }
    }, 4000);
  }

  // Run initialization when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
