/* =========================================================
   Assignment 10 — Personal Portfolio (DOM Logic)
   ---------------------------------------------------------
   1) Active nav link on scroll
   2) Dark / Light theme switch
   3) Portfolio Navs & Tabs (filter)
   4) Testimonials carousel
   5) Settings sidebar (fonts + theme colors)
   6) Scroll to top button
   +  Bonus: mobile menu button + custom selects in contact form
   ========================================================= */

const root = document.documentElement;

// localStorage can throw (private mode / blocked storage) → wrap it
const storage = {
  get(key) {
    try { return localStorage.getItem(key); } catch { return null; }
  },
  set(key, value) {
    try { localStorage.setItem(key, value); } catch {}
  },
  remove(key) {
    try { localStorage.removeItem(key); } catch {}
  },
};

/* =========================================================
   1) ACTIVE NAV LINK ON SCROLL
   ========================================================= */
const header = document.getElementById("header");
const navLinksBox = document.querySelector(".nav-links");
const navLinks = document.querySelectorAll('.nav-links a[href^="#"]');

// Each link + the section it points to
const navTargets = Array.from(navLinks)
  .map((link) => ({ link, section: document.querySelector(link.getAttribute("href")) }))
  .filter((item) => item.section);

function setActiveLink() {
  const offset = header.offsetHeight + 40;
  let current = navTargets[0];

  // last section whose top is above the scroll line wins
  // (so "skills" keeps "عني" active and "statistics" keeps "التوصيات" active)
  navTargets.forEach((item) => {
    if (window.scrollY + offset >= item.section.offsetTop) current = item;
  });

  // bottom of page → last link (contact)
  if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 5) {
    current = navTargets[navTargets.length - 1];
  }

  navTargets.forEach(({ link }) => {
    const isActive = link === current.link;
    link.classList.toggle("active", isActive);
    if (isActive) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
}

/* ---------- Bonus: mobile menu button ----------
   The CSS already hides .nav-links under 1024px and shows it with
   .nav-links.active, but the HTML has no button → we create it here. */
const menuBtn = document.createElement("button");
menuBtn.type = "button";
menuBtn.className =
  "mobile-menu-btn w-12 h-12 rounded-lg text-2xl text-slate-600 dark:text-slate-300 hover:text-primary transition-colors";
menuBtn.setAttribute("aria-label", "فتح القائمة");
menuBtn.setAttribute("aria-expanded", "false");
menuBtn.innerHTML = '<i class="fa-solid fa-bars" aria-hidden="true"></i>';
navLinksBox.parentElement.appendChild(menuBtn);

function toggleMobileMenu(open) {
  const isOpen = open ?? !navLinksBox.classList.contains("active");
  navLinksBox.classList.toggle("active", isOpen);
  menuBtn.setAttribute("aria-expanded", String(isOpen));
  menuBtn.setAttribute("aria-label", isOpen ? "إغلاق القائمة" : "فتح القائمة");
  menuBtn.innerHTML = `<i class="fa-solid ${isOpen ? "fa-xmark" : "fa-bars"}" aria-hidden="true"></i>`;
}

menuBtn.addEventListener("click", () => toggleMobileMenu());
navLinks.forEach((link) => link.addEventListener("click", () => toggleMobileMenu(false)));
window.addEventListener("resize", () => {
  if (window.innerWidth > 1024) toggleMobileMenu(false);
});

/* =========================================================
   2) DARK / LIGHT THEME  → add / remove "dark" on <html>
   ========================================================= */
const themeBtn = document.getElementById("theme-toggle-button");

function applyTheme(theme) {
  root.classList.toggle("dark", theme === "dark");
  themeBtn.setAttribute("aria-pressed", String(theme === "dark"));
}

themeBtn.addEventListener("click", () => {
  const newTheme = root.classList.contains("dark") ? "light" : "dark";
  applyTheme(newTheme);
  storage.set("theme", newTheme);
});

applyTheme(storage.get("theme") || (root.classList.contains("dark") ? "dark" : "light"));

/* =========================================================
   3) PORTFOLIO NAVS & TABS (without Bootstrap)
   ========================================================= */
const filterButtons = document.querySelectorAll(".portfolio-filter");
const portfolioItems = document.querySelectorAll(".portfolio-item");

const ACTIVE_TAB = ["active", "bg-linear-to-r", "from-primary", "to-secondary", "text-white", "hover:shadow-lg", "hover:shadow-primary/50"];
const INACTIVE_TAB = ["bg-white", "dark:bg-slate-800", "text-slate-600", "dark:text-slate-300", "hover:bg-slate-100", "dark:hover:bg-slate-700", "border", "border-slate-300", "dark:border-slate-700"];

function setActiveTab(activeBtn) {
  filterButtons.forEach((btn) => {
    const isActive = btn === activeBtn;
    btn.classList.remove(...(isActive ? INACTIVE_TAB : ACTIVE_TAB));
    btn.classList.add(...(isActive ? ACTIVE_TAB : INACTIVE_TAB));
    btn.setAttribute("aria-pressed", String(isActive));
  });
}

function filterPortfolio(filter) {
  portfolioItems.forEach((item) => {
    const show = filter === "all" || item.dataset.category === filter;

    if (!show) {
      item.classList.add("hidden");
      return;
    }

    // show with a small fade + slide animation
    item.classList.remove("hidden");
    item.style.opacity = "0";
    item.style.transform = "translateY(20px)";
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        item.style.opacity = "1";
        item.style.transform = "translateY(0)";
      })
    );
  });
}

filterButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    setActiveTab(btn);
    filterPortfolio(btn.dataset.filter);
  });
});

/* =========================================================
   4) TESTIMONIALS CAROUSEL
   ========================================================= */
const track = document.getElementById("testimonials-carousel");
const cards = track.querySelectorAll(".testimonial-card");
const nextBtn = document.getElementById("next-testimonial");
const prevBtn = document.getElementById("prev-testimonial");
const carouselWrapper = track.closest(".relative");
const indicatorsBox = document.querySelector(".carousel-indicator").parentElement;

const AUTOPLAY_DELAY = 5000;
let currentSlide = 0;
let perView = getPerView();
let autoplayTimer = null;

// same breakpoints as the card classes: w-full sm:w-1/2 lg:w-1/3
function getPerView() {
  if (window.matchMedia("(min-width: 64rem)").matches) return 3;
  if (window.matchMedia("(min-width: 40rem)").matches) return 2;
  return 1;
}

const maxSlide = () => Math.max(cards.length - perView, 0);

const DOT_ACTIVE = ["bg-accent", "w-8"];
const DOT_INACTIVE = ["bg-slate-400", "dark:bg-slate-600", "w-3"];

// number of dots = number of possible positions (changes with screen size)
function buildIndicators() {
  indicatorsBox.innerHTML = "";
  for (let i = 0; i <= maxSlide(); i++) {
    const dot = document.createElement("button");
    dot.type = "button";
    dot.className =
      "carousel-indicator h-3 rounded-full transition-all duration-300 hover:scale-125 cursor-pointer";
    dot.dataset.index = i;
    dot.setAttribute("role", "tab");
    dot.setAttribute("aria-label", `التوصية ${i + 1}`);
    dot.addEventListener("click", () => {
      goToSlide(i);
      restartAutoplay();
    });
    indicatorsBox.appendChild(dot);
  }
}

function updateCarousel() {
  // RTL: cards flow to the left → move the track in the positive direction
  const dir = getComputedStyle(track).direction === "rtl" ? 1 : -1;
  track.style.transform = `translateX(${dir * currentSlide * (100 / perView)}%)`;

  indicatorsBox.querySelectorAll(".carousel-indicator").forEach((dot, i) => {
    const isActive = i === currentSlide;
    dot.classList.remove(...(isActive ? DOT_INACTIVE : DOT_ACTIVE));
    dot.classList.add(...(isActive ? DOT_ACTIVE : DOT_INACTIVE));
    dot.setAttribute("aria-selected", String(isActive));
  });
}

function goToSlide(index) {
  if (index > maxSlide()) index = 0; // loop to start
  if (index < 0) index = maxSlide(); // loop to end
  currentSlide = index;
  updateCarousel();
}

const nextSlide = () => goToSlide(currentSlide + 1);
const prevSlide = () => goToSlide(currentSlide - 1);

nextBtn.addEventListener("click", () => { nextSlide(); restartAutoplay(); });
prevBtn.addEventListener("click", () => { prevSlide(); restartAutoplay(); });

// autoplay (pauses on hover)
function startAutoplay() {
  stopAutoplay();
  autoplayTimer = setInterval(nextSlide, AUTOPLAY_DELAY);
}
function stopAutoplay() {
  clearInterval(autoplayTimer);
}
function restartAutoplay() {
  startAutoplay();
}

carouselWrapper.addEventListener("mouseenter", stopAutoplay);
carouselWrapper.addEventListener("mouseleave", startAutoplay);

// swipe on touch screens (arrows are hidden on mobile)
let touchStartX = 0;
track.addEventListener("touchstart", (e) => {
  touchStartX = e.touches[0].clientX;
  stopAutoplay();
}, { passive: true });

track.addEventListener("touchend", (e) => {
  const diff = e.changedTouches[0].clientX - touchStartX;
  if (Math.abs(diff) > 50) {
    // RTL: swipe right → next card (coming from the left)
    diff > 0 ? nextSlide() : prevSlide();
  }
  startAutoplay();
});

// keyboard arrows when focus is inside the carousel
carouselWrapper.addEventListener("keydown", (e) => {
  if (e.key === "ArrowLeft") nextSlide();
  if (e.key === "ArrowRight") prevSlide();
});

window.addEventListener("resize", () => {
  const newPerView = getPerView();
  if (newPerView === perView) return;
  perView = newPerView;
  currentSlide = Math.min(currentSlide, maxSlide());
  buildIndicators();
  updateCarousel();
});

buildIndicators();
updateCarousel();
startAutoplay();

/* =========================================================
   5) SETTINGS SIDEBAR → fonts + theme colors
   ========================================================= */
const settingsToggle = document.getElementById("settings-toggle");
const settingsSidebar = document.getElementById("settings-sidebar");
const closeSettingsBtn = document.getElementById("close-settings");
const resetSettingsBtn = document.getElementById("reset-settings");
const fontOptions = document.querySelectorAll(".font-option");
const colorsGrid = document.getElementById("theme-colors-grid");

/* ---------- open / close ---------- */
function openSettings() {
  settingsSidebar.classList.remove("translate-x-full");
  settingsSidebar.setAttribute("aria-hidden", "false");
  settingsToggle.setAttribute("aria-expanded", "true");
  // move the gear with the sidebar (sidebar width = w-80 = 20rem)
  settingsToggle.style.transform = "translateY(-50%) translateX(-20rem)";
}

function closeSettings() {
  settingsSidebar.classList.add("translate-x-full");
  settingsSidebar.setAttribute("aria-hidden", "true");
  settingsToggle.setAttribute("aria-expanded", "false");
  settingsToggle.style.transform = "translateY(-50%)";
}

const isSettingsOpen = () => !settingsSidebar.classList.contains("translate-x-full");

settingsToggle.addEventListener("click", () => (isSettingsOpen() ? closeSettings() : openSettings()));
closeSettingsBtn.addEventListener("click", closeSettings);

// close when clicking outside or pressing Escape
document.addEventListener("click", (e) => {
  if (isSettingsOpen() && !settingsSidebar.contains(e.target) && !settingsToggle.contains(e.target)) {
    closeSettings();
  }
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && isSettingsOpen()) closeSettings();
});

/* ---------- fonts ---------- */
const FONTS = ["alexandria", "tajawal", "cairo"];
const DEFAULT_FONT = "tajawal";
const FONT_ACTIVE = ["active", "border-primary", "bg-slate-50", "dark:bg-slate-800/50"];
const FONT_INACTIVE = ["border-slate-200", "dark:border-slate-700"];

function applyFont(font) {
  if (!FONTS.includes(font)) font = DEFAULT_FONT;

  document.body.classList.remove(...FONTS.map((f) => `font-${f}`));
  document.body.classList.add(`font-${font}`);

  fontOptions.forEach((btn) => {
    const isActive = btn.dataset.font === font;
    btn.classList.remove(...(isActive ? FONT_INACTIVE : FONT_ACTIVE));
    btn.classList.add(...(isActive ? FONT_ACTIVE : FONT_INACTIVE));
    btn.setAttribute("aria-checked", String(isActive));
  });
}

fontOptions.forEach((btn) => {
  btn.addEventListener("click", () => {
    applyFont(btn.dataset.font);
    storage.set("font", btn.dataset.font);
  });
});

/* ---------- theme colors ---------- */
// every color changes the 3 CSS variables used by the whole design
const THEME_COLORS = [
  { name: "بنفسجي (الافتراضي)", primary: "#6366f1", secondary: "#8b5cf6", accent: "#a855f7" },
  { name: "أزرق", primary: "#3b82f6", secondary: "#06b6d4", accent: "#0ea5e9" },
  { name: "أخضر", primary: "#10b981", secondary: "#14b8a6", accent: "#22c55e" },
  { name: "وردي", primary: "#ec4899", secondary: "#f43f5e", accent: "#d946ef" },
  { name: "برتقالي", primary: "#f97316", secondary: "#f59e0b", accent: "#ef4444" },
  { name: "أحمر", primary: "#ef4444", secondary: "#e11d48", accent: "#f97316" },
  { name: "سماوي", primary: "#0891b2", secondary: "#2563eb", accent: "#6366f1" },
  { name: "ذهبي", primary: "#ca8a04", secondary: "#d97706", accent: "#ea580c" },
];

const SWATCH_ACTIVE = ["ring-2", "ring-primary", "ring-offset-2", "ring-offset-white", "dark:ring-offset-slate-900"];

// build the swatches (the grid is empty in the HTML)
THEME_COLORS.forEach((color, index) => {
  const swatch = document.createElement("button");
  swatch.type = "button";
  swatch.className =
    "color-swatch w-full h-12 rounded-xl flex items-center justify-center transition-all duration-300 hover:scale-110 cursor-pointer shadow-md";
  swatch.style.background = `linear-gradient(135deg, ${color.primary}, ${color.secondary})`;
  swatch.dataset.index = index;
  swatch.title = color.name;
  swatch.setAttribute("role", "radio");
  swatch.setAttribute("aria-label", color.name);
  swatch.innerHTML = '<i class="fa-solid fa-check text-white opacity-0 transition-opacity" aria-hidden="true"></i>';

  swatch.addEventListener("click", () => {
    applyColor(index);
    storage.set("colorIndex", index);
  });

  colorsGrid.appendChild(swatch);
});

function applyColor(index) {
  const color = THEME_COLORS[index] || THEME_COLORS[0];
  root.style.setProperty("--color-primary", color.primary);
  root.style.setProperty("--color-secondary", color.secondary);
  root.style.setProperty("--color-accent", color.accent);

  colorsGrid.querySelectorAll(".color-swatch").forEach((swatch, i) => {
    const isActive = i === Number(index);
    swatch.classList.toggle("active", isActive);
    SWATCH_ACTIVE.forEach((cls) => swatch.classList.toggle(cls, isActive));
    swatch.setAttribute("aria-checked", String(isActive));
    const icon = swatch.querySelector("i");
    icon.classList.toggle("opacity-0", !isActive);
    icon.classList.toggle("opacity-100", isActive);
  });
}

/* ---------- reset ---------- */
resetSettingsBtn.addEventListener("click", () => {
  applyFont(DEFAULT_FONT);
  applyColor(0);
  storage.remove("font");
  storage.remove("colorIndex");
});

// restore saved choices
applyFont(storage.get("font") || DEFAULT_FONT);
applyColor(storage.get("colorIndex") || 0);

/* =========================================================
   6) SCROLL TO TOP BUTTON
   ========================================================= */
const scrollTopBtn = document.getElementById("scroll-to-top");

function toggleScrollTopBtn() {
  const show = window.scrollY > 300;
  scrollTopBtn.classList.toggle("opacity-0", !show);
  scrollTopBtn.classList.toggle("invisible", !show);
  scrollTopBtn.classList.toggle("opacity-100", show);
  scrollTopBtn.classList.toggle("visible", show);
}

scrollTopBtn.addEventListener("click", () => {
  window.scrollTo({ top: 0, behavior: "smooth" });
});

/* =========================================================
   Bonus: custom selects in the contact form
   ========================================================= */
document.querySelectorAll(".custom-select-wrapper").forEach((wrapper) => {
  const select = wrapper.querySelector(".custom-select");
  const optionsBox = wrapper.querySelector(".custom-options");
  const selectedText = select.querySelector(".selected-text");
  const arrow = select.querySelector(".fa-chevron-down");

  // hidden input so the value is sent with the form
  const hiddenInput = document.createElement("input");
  hiddenInput.type = "hidden";
  hiddenInput.name = select.dataset.name;
  wrapper.appendChild(hiddenInput);

  const setOpen = (open) => {
    optionsBox.classList.toggle("hidden", !open);
    select.setAttribute("aria-expanded", String(open));
    arrow.style.rotate = open ? "180deg" : "0deg";
  };

  select.addEventListener("click", () => setOpen(optionsBox.classList.contains("hidden")));
  select.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      setOpen(optionsBox.classList.contains("hidden"));
    }
    if (e.key === "Escape") setOpen(false);
  });

  optionsBox.querySelectorAll(".custom-option").forEach((option) => {
    option.addEventListener("click", () => {
      selectedText.textContent = option.dataset.value;
      selectedText.classList.remove("text-slate-500", "dark:text-slate-400");
      selectedText.classList.add("text-slate-800", "dark:text-white");
      hiddenInput.value = option.dataset.value;
      optionsBox.querySelectorAll(".custom-option").forEach((o) => o.setAttribute("aria-selected", "false"));
      option.setAttribute("aria-selected", "true");
      setOpen(false);
    });
  });

  document.addEventListener("click", (e) => {
    if (!wrapper.contains(e.target)) setOpen(false);
  });
});

/* =========================================================
   ONE SCROLL LISTENER → features 1 & 6
   ========================================================= */
let ticking = false;
window.addEventListener("scroll", () => {
  if (ticking) return;
  ticking = true;
  requestAnimationFrame(() => {
    setActiveLink();
    toggleScrollTopBtn();
    ticking = false;
  });
});

setActiveLink();
toggleScrollTopBtn();
