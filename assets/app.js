(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
  const storage = {
    get(key) {
      try { return localStorage.getItem(key); } catch { return null; }
    },
    set(key, value) {
      try { localStorage.setItem(key, value); } catch { return; }
    }
  };

  const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  let manualReduced = storage.get("sevin-reduced-motion") === "1";
  const isReduced = () => manualReduced || motionQuery.matches;
  let toastTimer;

  function toast(message) {
    const element = $("toast");
    if (!element) return;
    element.textContent = message;
    element.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { element.hidden = true; }, 2800);
  }

  function setText(id, value) {
    const element = $(id);
    if (element && value) element.textContent = value;
  }

  function renderConfig(config) {
    if (!config || typeof config !== "object") return;
    const phone = config.phone || "+989173110494";
    const whatsapp = config.whatsapp || phone;
    const description = config.tagline || config.title || "آتلیه عکس سوین";
    document.title = config.name && config.title ? `${config.name} | ${config.title}` : document.title;
    const meta = document.querySelector('meta[name="description"]');
    if (meta && description) meta.content = description;
    setText("heroTagline", config.tagline || config.title);
    setText("aboutText", config.about);
    setText("contactAbout", config.about);
    setText("locationText", config.location ? `${config.location} — شیراز` : "شیراز");
    setText("footerNote", config.footerNote);
    const callLink = $("callLink");
    const whatsappLink = $("whatsappLink");
    const heroCall = document.querySelector('.hero-actions a[href^="tel:"]');
    if (callLink) callLink.href = `tel:${String(phone).replace(/\s/g, "")}`;
    if (heroCall) heroCall.href = `tel:${String(phone).replace(/\s/g, "")}`;
    if (whatsappLink) whatsappLink.href = `https://wa.me/${String(whatsapp).replace(/\D/g, "")}`;

    const services = $("servicesList");
    if (services && Array.isArray(config.services) && config.services.length) {
      services.replaceChildren(...config.services.map((service, index) => {
        const item = document.createElement("li");
        const number = document.createElement("span");
        number.textContent = String(index + 1).padStart(2, "0");
        item.append(number, document.createTextNode(service));
        return item;
      }));
    }

    const socials = $("socialLinks");
    if (socials && Array.isArray(config.socials) && config.socials.length) {
      socials.replaceChildren(...config.socials.filter((item) => item && item.url).map((item) => {
        const link = document.createElement("a");
        link.href = item.url;
        link.target = "_blank";
        link.rel = "noopener";
        link.textContent = item.label || item.type;
        return link;
      }));
    }
  }

  fetch("config.json", { cache: "no-cache" })
    .then((response) => response.ok ? response.json() : null)
    .then(renderConfig)
    .catch(() => {});

  const header = $("siteHeader");
  const menuButton = $("menuButton");
  const mobileMenu = $("mobileMenu");

  function setMenu(open) {
    if (!menuButton || !mobileMenu) return;
    menuButton.setAttribute("aria-expanded", String(open));
    menuButton.setAttribute("aria-label", open ? "بستن منو" : "باز کردن منو");
    mobileMenu.hidden = !open;
    document.body.classList.toggle("menu-open", open);
  }

  menuButton?.addEventListener("click", () => {
    setMenu(menuButton.getAttribute("aria-expanded") !== "true");
  });
  $$("#mobileMenu a").forEach((link) => link.addEventListener("click", () => setMenu(false)));

  const installButtons = [$("installButton"), $("installButtonSecondary")].filter(Boolean);
  let deferredPrompt = null;
  const isStandalone = () => window.matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  let modalReturnFocus = null;

  function openModal(modal) {
    if (!modal) return;
    modalReturnFocus = document.activeElement;
    modal.hidden = false;
    document.body.classList.add("modal-open");
    const focusTarget = modal.querySelector("[data-autofocus]") || modal.querySelector("button");
    focusTarget?.focus();
  }

  function closeModal(modal) {
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    document.body.classList.remove("modal-open");
    if (modalReturnFocus instanceof HTMLElement) modalReturnFocus.focus();
  }

  async function shareSite() {
    const shareData = {
      title: document.title,
      text: "آتلیه عکس سوین — لحظه می‌گذرد، احساس می‌ماند",
      url: location.href
    };
    if (navigator.share) {
      try {
        await navigator.share(shareData);
        closeModal($("installModal"));
        return true;
      } catch (error) {
        if (error.name === "AbortError") return false;
      }
    }
    try {
      await navigator.clipboard.writeText(location.href);
      toast("لینک سایت کپی شد.");
      closeModal($("installModal"));
      return true;
    } catch {
      toast("لینک سایت را از نوار آدرس کپی کن.");
      return false;
    }
  }

  async function promptInstall() {
    if (isStandalone()) {
      toast("اپلیکیشن سوین هم‌اکنون روی این دستگاه نصب است.");
      return;
    }
    if (isIOS()) {
      if (navigator.share) await shareSite();
      else openModal($("installModal"));
      return;
    }
    if (!deferredPrompt) {
      openModal($("installModal"));
      return;
    }
    const prompt = deferredPrompt;
    deferredPrompt = null;
    try {
      await prompt.prompt();
      const choice = await prompt.userChoice;
      if (choice.outcome === "accepted") toast("اپلیکیشن سوین در حال نصب است.");
    } catch {
      openModal($("installModal"));
    }
  }

  installButtons.forEach((button) => button.addEventListener("click", promptInstall));
  $("installShareButton")?.addEventListener("click", shareSite);
  $("installClose")?.addEventListener("click", () => closeModal($("installModal")));
  $("installCancel")?.addEventListener("click", () => closeModal($("installModal")));
  $("installModal")?.addEventListener("click", (event) => {
    if (event.target === $("installModal")) closeModal($("installModal"));
  });
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    deferredPrompt = event;
  });
  window.addEventListener("appinstalled", () => {
    deferredPrompt = null;
    installButtons.forEach((button) => { button.textContent = "نصب شد"; });
    closeModal($("installModal"));
    toast("اپلیکیشن سوین نصب شد.");
  });

  const reducedToggle = $("reducedMotionToggle");
  const galleryCards = $$(".gallery-card");
  let galleryObserver = null;

  function revealGallery() {
    if (isReduced() || !("IntersectionObserver" in window)) {
      galleryCards.forEach((card) => card.classList.add("is-visible"));
      return;
    }
    if (!galleryObserver) {
      galleryObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            galleryObserver.unobserve(entry.target);
          }
        });
      }, { threshold: 0.12, rootMargin: "0px 0px -30px" });
    }
    galleryCards.forEach((card) => {
      if (!card.classList.contains("is-visible")) galleryObserver.observe(card);
    });
  }

  function applyMotionPreference() {
    const reduced = isReduced();
    document.body.classList.toggle("reduced-motion", reduced);
    if (reducedToggle) {
      reducedToggle.setAttribute("aria-pressed", String(manualReduced));
      reducedToggle.textContent = manualReduced ? "حرکت عادی" : "کاهش حرکت";
    }
    if (reduced) {
      galleryCards.forEach((card) => card.classList.add("is-visible"));
      galleryObserver?.disconnect();
    } else {
      revealGallery();
    }
    updateStory();
    updateParallax();
  }

  reducedToggle?.addEventListener("click", () => {
    manualReduced = !manualReduced;
    storage.set("sevin-reduced-motion", manualReduced ? "1" : "0");
    applyMotionPreference();
  });
  motionQuery.addEventListener?.("change", applyMotionPreference);

  const storyTrack = $("storyTrack");
  const storySlides = $$(".story-slide");
  const storyBeats = [
    { kicker: "THE OBJECT", title: "هر قاب، یک حس", text: "از اولین نگاه تا آخرین فریم، جزئیات را با دقت ثبت می‌کنیم." },
    { kicker: "THE APPROACH", title: "نزدیک‌تر به لحظه", text: "نور طبیعی، فضای آرام و همراهی تیم، تصویر را به احساس نزدیک می‌کند." },
    { kicker: "THE APERTURE", title: "جزئیات، روایت می‌شوند", text: "حلقه، گل، لباس و کفش؛ هر جزئی بخشی از داستان شماست." },
    { kicker: "THROUGH THE FRAME", title: "نگاه خودت را بساز", text: "از پرتره عروس تا عکس خانوادگی، قاب را مطابق حس خودت انتخاب می‌کنیم." },
    { kicker: "FIELD NOTES", title: "لحظه‌ای که می‌ماند", text: "رنگی یا سیاه و سفید، نگاه سینماتیک سوین در هر فریم ادامه دارد." },
    { kicker: "THE HANDOFF", title: "آماده ثبت داستان شما", text: "برای رزرو نوبت یا مشاوره، تماس بگیرید یا در شبکه‌های اجتماعی پیام دهید." }
  ];
  let currentBeat = -1;

  function updateStory() {
    if (!storyTrack || !storySlides.length) return;
    const progressBar = $("storyProgress");
    if (isReduced()) {
      if (progressBar) progressBar.style.transform = "scaleX(0)";
      return;
    }
    const rect = storyTrack.getBoundingClientRect();
    const scrollable = Math.max(storyTrack.offsetHeight - window.innerHeight, 1);
    const progress = clamp(-rect.top / scrollable);
    const position = progress * (storyBeats.length - 1);
    storySlides.forEach((slide, index) => {
      const opacity = clamp(1 - Math.abs(position - index));
      slide.style.opacity = String(opacity);
      slide.style.transform = `translate3d(0, ${(index - position) * 3}%, 0) scale(${1.07 - opacity * 0.07})`;
      slide.classList.toggle("is-active", opacity > 0.5);
    });
    const beatIndex = Math.round(position);
    if (beatIndex !== currentBeat) {
      currentBeat = beatIndex;
      const beat = storyBeats[beatIndex];
      setText("storyCurrent", String(beatIndex + 1).padStart(2, "0"));
      setText("storyKicker", beat.kicker);
      setText("storyTitle", beat.title);
      setText("storyText", beat.text);
    }
    if (progressBar) progressBar.style.transform = `scaleX(${progress})`;
  }

  const heroImage = document.querySelector(".hero-media img");
  const panSurface = $("panSurface");
  const detailImage = $("detailImage");

  function updateParallax() {
    if (!heroImage || !panSurface || !detailImage) return;
    if (isReduced()) {
      heroImage.style.transform = "";
      detailImage.style.transform = "";
      return;
    }
    const scroll = window.scrollY;
    if (scroll < window.innerHeight * 1.3) {
      heroImage.style.transform = `translate3d(0, ${scroll * 0.16}px, 0) scale(1.08)`;
    }
    const rect = panSurface.getBoundingClientRect();
    if (rect.bottom > 0 && rect.top < window.innerHeight) {
      const progress = clamp((window.innerHeight - rect.top) / (window.innerHeight + rect.height));
      detailImage.style.transform = `translate3d(0, ${(progress - 0.5) * -7}%, 0) scale(1.06)`;
    }
  }

  let scrollTicking = false;
  function requestScrollUpdate() {
    if (scrollTicking) return;
    scrollTicking = true;
    requestAnimationFrame(() => {
      header?.classList.toggle("is-scrolled", window.scrollY > 36);
      updateStory();
      updateParallax();
      scrollTicking = false;
    });
  }
  window.addEventListener("scroll", requestScrollUpdate, { passive: true });
  window.addEventListener("resize", requestScrollUpdate);

  const irisBlades = $("irisBlades");
  const irisSample = $("irisSample");
  const apertureRange = $("apertureRange");
  const apertureValue = $("apertureValue");
  const svgNamespace = "http://www.w3.org/2000/svg";
  const blades = Array.from({ length: 9 }, () => {
    const line = document.createElementNS(svgNamespace, "line");
    irisBlades?.append(line);
    return line;
  });
  const aperturePresets = {
    open: { radius: 78, rotation: 0, blur: 4.5 },
    balanced: { radius: 52, rotation: 18, blur: 1.5 },
    narrow: { radius: 28, rotation: 36, blur: 0 }
  };

  function setIris(radius, rotation, blur) {
    blades.forEach((line, index) => {
      const outerAngle = (index * 40 - 90) * Math.PI / 180;
      const innerAngle = (index * 40 - 90 + rotation) * Math.PI / 180;
      const outerRadius = 92;
      const innerRadius = radius * 0.92;
      line.setAttribute("x1", String(100 + Math.cos(outerAngle) * outerRadius));
      line.setAttribute("y1", String(100 + Math.sin(outerAngle) * outerRadius));
      line.setAttribute("x2", String(100 + Math.cos(innerAngle) * innerRadius));
      line.setAttribute("y2", String(100 + Math.sin(innerAngle) * innerRadius));
    });
    if (irisSample) irisSample.style.filter = `blur(${blur}px)`;
    if (apertureValue) apertureValue.value = `${Math.round(radius)}%`;
    $$("[data-preset]").forEach((button) => {
      const preset = aperturePresets[button.dataset.preset];
      const active = preset && Math.abs(preset.radius - radius) < 0.5;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-pressed", String(active));
    });
  }

  $$("[data-preset]").forEach((button) => {
    button.addEventListener("click", () => {
      const preset = aperturePresets[button.dataset.preset];
      if (!preset || !apertureRange) return;
      apertureRange.value = String(preset.radius);
      setIris(preset.radius, preset.rotation, preset.blur);
    });
  });
  apertureRange?.addEventListener("input", () => {
    const radius = Number(apertureRange.value);
    const rotation = (78 - radius) * 0.72;
    const blur = clamp((radius - 28) / 50) * 4.5;
    setIris(radius, rotation, blur);
  });
  setIris(52, 18, 1.5);

  const exposureRange = $("exposureRange");
  const exposureTop = $("exposureTop");
  const exposureLine = $("exposureLine");
  const exposureValue = $("exposureValue");
  function updateExposure() {
    if (!exposureRange) return;
    const value = Number(exposureRange.value);
    if (exposureTop) exposureTop.style.clipPath = `inset(0 0 0 ${100 - value}%)`;
    if (exposureLine) exposureLine.style.left = `${value}%`;
    if (exposureValue) exposureValue.value = `${value}%`;
  }
  exposureRange?.addEventListener("input", updateExposure);
  updateExposure();

  galleryCards.forEach((card) => {
    card.addEventListener("pointermove", (event) => {
      if (isReduced() || event.pointerType === "touch") return;
      const rect = card.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width - 0.5;
      const y = (event.clientY - rect.top) / rect.height - 0.5;
      card.style.setProperty("--ry", `${x * 5}deg`);
      card.style.setProperty("--rx", `${-y * 5}deg`);
    });
    card.addEventListener("pointerleave", () => {
      card.style.setProperty("--ry", "0deg");
      card.style.setProperty("--rx", "0deg");
    });
  });

  const lightbox = $("lightbox");
  const lightboxImage = $("lightboxImage");
  const lightboxCaption = $("lightboxCaption");
  const lightboxClose = $("lightboxClose");
  let activeImage = 0;
  let lightboxReturnFocus = null;

  function showLightbox(index) {
    if (!lightbox || !galleryCards.length) return;
    activeImage = (index + galleryCards.length) % galleryCards.length;
    const card = galleryCards[activeImage];
    lightboxReturnFocus = document.activeElement;
    lightboxImage.src = card.dataset.full;
    lightboxImage.alt = card.dataset.caption || "تصویر گالری سوین";
    lightboxCaption.textContent = `${card.dataset.caption || "گالری سوین"} · ${String(activeImage + 1).padStart(2, "0")} / ${String(galleryCards.length).padStart(2, "0")}`;
    lightbox.hidden = false;
    document.body.classList.add("lightbox-open");
    lightboxClose?.focus();
  }

  function closeLightbox() {
    if (!lightbox || lightbox.hidden) return;
    lightbox.hidden = true;
    document.body.classList.remove("lightbox-open");
    if (lightboxReturnFocus instanceof HTMLElement) lightboxReturnFocus.focus();
  }

  galleryCards.forEach((card, index) => card.addEventListener("click", () => showLightbox(index)));
  lightboxClose?.addEventListener("click", closeLightbox);
  $("lightboxPrev")?.addEventListener("click", () => showLightbox(activeImage - 1));
  $("lightboxNext")?.addEventListener("click", () => showLightbox(activeImage + 1));
  lightbox?.addEventListener("click", (event) => {
    if (event.target === lightbox) closeLightbox();
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      setMenu(false);
      closeLightbox();
      closeModal($("installModal"));
    }
    if (!lightbox || lightbox.hidden) return;
    if (event.key === "ArrowLeft") showLightbox(activeImage - 1);
    if (event.key === "ArrowRight") showLightbox(activeImage + 1);
  });

  $("replayButton")?.addEventListener("click", () => {
    $("story")?.scrollIntoView({ behavior: isReduced() ? "auto" : "smooth", block: "start" });
  });
  setText("year", String(new Date().getFullYear()));

  applyMotionPreference();
  requestScrollUpdate();

  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("sw.js").catch(() => {});
    });
  }
})();
