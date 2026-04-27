(function () {
  const slider = document.querySelector("[data-slider]");
  if (!slider) return;

  const slides = slider.querySelectorAll(".slide");
  const prev = slider.querySelector(".slider__arrow--prev");
  const next = slider.querySelector(".slider__arrow--next");
  const dotsContainer = slider.querySelector(".slider__dots");
  let index = 0;

  /** Автолистание; интервал из site-brain.js (config.slider.autoplayMs) */
  const AUTOPLAY_MS =
    (typeof LuxeNails !== "undefined" && LuxeNails.config && LuxeNails.config.slider && LuxeNails.config.slider.autoplayMs) ||
    4000;
  let autoplayId = null;
  let autoplayPausedByHover = false;

  function stopAutoplay() {
    if (autoplayId !== null) {
      window.clearInterval(autoplayId);
      autoplayId = null;
    }
  }

  function scheduleAutoplay() {
    stopAutoplay();
    if (autoplayPausedByHover || document.hidden) return;
    autoplayId = window.setInterval(() => goTo(index + 1), AUTOPLAY_MS);
  }

  function goTo(i) {
    index = (i + slides.length) % slides.length;
    slides.forEach((s, j) => s.classList.toggle("is-active", j === index));
    dotsContainer.querySelectorAll(".slider__dot").forEach((d, j) => {
      d.classList.toggle("is-active", j === index);
      d.setAttribute("aria-selected", j === index ? "true" : "false");
    });
    scheduleAutoplay();
  }

  slides.forEach((_, i) => {
    const dot = document.createElement("button");
    dot.type = "button";
    dot.className = "slider__dot" + (i === 0 ? " is-active" : "");
    dot.setAttribute("role", "tab");
    dot.setAttribute("aria-label", "Слайд " + (i + 1));
    dot.setAttribute("aria-selected", i === 0 ? "true" : "false");
    dot.addEventListener("click", () => goTo(i));
    dotsContainer.appendChild(dot);
  });

  prev.addEventListener("click", () => goTo(index - 1));
  next.addEventListener("click", () => goTo(index + 1));

  slider.addEventListener("mouseenter", () => {
    autoplayPausedByHover = true;
    stopAutoplay();
  });
  slider.addEventListener("mouseleave", () => {
    autoplayPausedByHover = false;
    scheduleAutoplay();
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stopAutoplay();
    else scheduleAutoplay();
  });

  let touchStartX = 0;
  const viewport = slider.querySelector(".slider__viewport");
  viewport.addEventListener(
    "touchstart",
    (e) => {
      touchStartX = e.changedTouches[0].screenX;
    },
    { passive: true }
  );
  viewport.addEventListener(
    "touchend",
    (e) => {
      const dx = e.changedTouches[0].screenX - touchStartX;
      if (dx > 50) goTo(index - 1);
      else if (dx < -50) goTo(index + 1);
    },
    { passive: true }
  );

  scheduleAutoplay();
})();

(function () {
  const header = document.querySelector(".header");
  const toggle = document.querySelector(".menu-toggle");
  if (!header || !toggle) return;

  function closeHeaderWhy() {
    const whyWrap = document.querySelector("[data-header-why]");
    const whyBtn = document.querySelector("[data-header-why-toggle]");
    const whyPanel = document.getElementById("header-why-panel");
    if (!whyWrap || !whyBtn || !whyPanel) return;
    whyWrap.classList.remove("is-open");
    whyBtn.setAttribute("aria-expanded", "false");
    whyPanel.hidden = true;
  }

  toggle.addEventListener("click", () => {
    closeHeaderWhy();
    const more = document.querySelector("[data-nav-more]");
    const moreBtn = document.querySelector("[data-nav-more-toggle]");
    const morePanel = document.getElementById("nav-more-panel");
    if (more && moreBtn && morePanel) {
      more.classList.remove("is-open");
      moreBtn.setAttribute("aria-expanded", "false");
      morePanel.hidden = true;
    }
    const open = header.classList.toggle("nav-open");
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
    toggle.setAttribute("aria-label", open ? "Закрыть меню" : "Открыть меню");
  });

  header.querySelectorAll(".nav a, .nav-more__panel a").forEach((link) => {
    link.addEventListener("click", () => {
      header.classList.remove("nav-open");
      toggle.setAttribute("aria-expanded", "false");
      closeHeaderWhy();
      const more = document.querySelector("[data-nav-more]");
      const moreBtn = document.querySelector("[data-nav-more-toggle]");
      const morePanel = document.getElementById("nav-more-panel");
      if (more && moreBtn && morePanel) {
        more.classList.remove("is-open");
        moreBtn.setAttribute("aria-expanded", "false");
        morePanel.hidden = true;
      }
    });
  });
})();

(function () {
  const wrap = document.querySelector("[data-nav-more]");
  const btn = document.querySelector("[data-nav-more-toggle]");
  const panel = document.getElementById("nav-more-panel");
  if (!wrap || !btn || !panel) return;

  function setMoreOpen(open) {
    wrap.classList.toggle("is-open", open);
    btn.setAttribute("aria-expanded", open ? "true" : "false");
    panel.hidden = !open;
  }

  btn.addEventListener("click", (e) => {
    e.stopPropagation();
    setMoreOpen(!wrap.classList.contains("is-open"));
  });

  panel.addEventListener("click", (e) => e.stopPropagation());

  document.addEventListener("click", () => setMoreOpen(false));

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") setMoreOpen(false);
  });
})();

(function () {
  const wrap = document.querySelector("[data-header-why]");
  const btn = document.querySelector("[data-header-why-toggle]");
  const panel = document.getElementById("header-why-panel");
  if (!wrap || !btn || !panel) return;

  function setOpen(open) {
    wrap.classList.toggle("is-open", open);
    btn.setAttribute("aria-expanded", open ? "true" : "false");
    panel.hidden = !open;
  }

  btn.addEventListener("click", (e) => {
    e.stopPropagation();
    setOpen(!wrap.classList.contains("is-open"));
  });

  panel.addEventListener("click", (e) => e.stopPropagation());

  document.addEventListener("click", (e) => {
    if (!wrap.contains(e.target)) setOpen(false);
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") setOpen(false);
  });
})();

(function () {
  const header = document.querySelector(".header");
  const navLinks = document.querySelectorAll(".header__nav > a[href^='#']");
  if (!header || !navLinks.length) return;

  const spyEls = ["booking", "services", "work-gallery", "prices", "route"]
    .map((id) => ({ id, el: document.getElementById(id) }))
    .filter((x) => x.el);

  let ticking = false;

  function updateHeaderNav() {
    ticking = false;
    const y = window.scrollY || window.pageYOffset || 0;
    header.classList.toggle("is-scrolled", y > 24);

    const line = header.offsetHeight + 10;
    let activeId = spyEls.length ? spyEls[0].id : "";
    for (let i = 0; i < spyEls.length; i++) {
      const top = spyEls[i].el.getBoundingClientRect().top;
      if (top <= line) activeId = spyEls[i].id;
    }
    const doc = document.documentElement;
    const nearBottom = window.innerHeight + y >= doc.scrollHeight - 8;
    if (nearBottom && spyEls.length) activeId = spyEls[spyEls.length - 1].id;

    navLinks.forEach((a) => {
      const href = a.getAttribute("href") || "";
      a.classList.toggle("is-active", href === "#" + activeId);
    });
  }

  function onScrollOrResize() {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(updateHeaderNav);
    }
  }

  window.addEventListener("scroll", onScrollOrResize, { passive: true });
  window.addEventListener("resize", onScrollOrResize);
  updateHeaderNav();
})();

(function () {
  document.querySelectorAll("#visit-flow .visit-steps__item").forEach((el, i) => {
    el.style.setProperty("--stagger", String(i));
  });
})();

(function () {
  const root = document.querySelector("[data-gallery-filters]");
  if (!root) return;
  const items = root.querySelectorAll("[data-gallery-item]");
  const buttons = root.querySelectorAll("[data-gallery-filter]");

  function apply(filter) {
    items.forEach((el) => {
      const cat = el.getAttribute("data-category") || "";
      const show = filter === "all" || cat === filter;
      el.hidden = !show;
    });
    buttons.forEach((btn) => {
      const active = btn.getAttribute("data-gallery-filter") === filter;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", active ? "true" : "false");
    });
  }

  buttons.forEach((btn) => {
    btn.addEventListener("click", () => apply(btn.getAttribute("data-gallery-filter") || "all"));
  });

  function resetGalleryVisibility() {
    apply("all");
    root.querySelectorAll("[data-gallery-item]").forEach((el) => {
      el.removeAttribute("hidden");
      el.hidden = false;
    });
  }

  resetGalleryVisibility();
  window.addEventListener("pageshow", (e) => {
    if (e.persisted) resetGalleryVisibility();
  });
})();

(function () {
  const btn = document.querySelector("[data-back-top]");
  if (!btn) return;

  function toggle() {
    const threshold =
      (typeof LuxeNails !== "undefined" &&
        LuxeNails.config &&
        LuxeNails.config.ui &&
        LuxeNails.config.ui.backToTopVisibleAfterPx) ||
      420;
    btn.classList.toggle("is-visible", window.scrollY > threshold);
  }

  window.addEventListener("scroll", toggle, { passive: true });
  toggle();

  btn.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
})();

(function () {
  const wrap = document.querySelector(".reviews-tab");
  const toggle = document.querySelector("[data-reviews-toggle]");
  const panel = document.querySelector("[data-reviews-panel]");
  const closeBtn = document.querySelector("[data-reviews-close]");
  if (!wrap || !toggle || !panel || !closeBtn) return;

  function setOpen(open) {
    wrap.classList.toggle("is-open", open);
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
    panel.setAttribute("aria-hidden", open ? "false" : "true");
  }

  toggle.addEventListener("click", () => {
    setOpen(!wrap.classList.contains("is-open"));
  });
  closeBtn.addEventListener("click", () => setOpen(false));

  document.querySelectorAll('a[href="#reviews-tab"]').forEach((navOpenLink) => {
    navOpenLink.addEventListener("click", (e) => {
      e.preventDefault();
      setOpen(true);
    });
  });

  document.querySelectorAll("[data-reviews-open]").forEach((openBtn) => {
    openBtn.addEventListener("click", () => setOpen(true));
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") setOpen(false);
  });
})();

(function () {
  const root = document.querySelector(".lead-magnet");
  const form = document.querySelector("[data-lead-magnet]");
  const thanks = document.querySelector("[data-lead-thanks]");
  const promoEl = document.getElementById("lead-promo-code");
  const copyBtn = document.querySelector("[data-copy-promo]");
  if (!root || !form || !thanks || !promoEl) return;

  const promoFallback =
    (typeof LuxeNails !== "undefined" &&
      LuxeNails.config &&
      LuxeNails.config.promo &&
      LuxeNails.config.promo.defaultCode) ||
    "HELLO-LUXE";
  const PROMO = (promoEl.textContent || promoFallback).trim();

  function copyPromo(btn) {
    const code = (promoEl.textContent || PROMO).trim();
    const done = () => {
      if (!btn) return;
      const prev = btn.textContent;
      btn.textContent = "Скопировано";
      btn.classList.add("is-done");
      window.setTimeout(() => {
        btn.textContent = prev;
        btn.classList.remove("is-done");
      }, 2000);
    };

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(code).then(done).catch(() => {
        const ta = document.createElement("textarea");
        ta.value = code;
        ta.setAttribute("readonly", "");
        ta.style.position = "fixed";
        ta.style.left = "-9999px";
        document.body.appendChild(ta);
        ta.select();
        try {
          document.execCommand("copy");
          done();
        } finally {
          document.body.removeChild(ta);
        }
      });
      return;
    }
    const ta = document.createElement("textarea");
    ta.value = code;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.left = "-9999px";
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand("copy");
      done();
    } finally {
      document.body.removeChild(ta);
    }
  }

  if (copyBtn) {
    copyBtn.addEventListener("click", () => copyPromo(copyBtn));
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const thanksCode = thanks.querySelector(".lead-magnet__thanks-code");
    if (thanksCode) thanksCode.textContent = PROMO;
    root.classList.add("is-complete");
    thanks.hidden = false;
    thanks.scrollIntoView({ behavior: "smooth", block: "nearest" });
  });
})();

(function () {
  document.querySelectorAll("[data-copy-address]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const text = btn.getAttribute("data-address") || "";
      if (!text) return;
      const done = () => {
        const prev = btn.textContent;
        btn.textContent = "Скопировано";
        btn.classList.add("is-done");
        window.setTimeout(() => {
          btn.textContent = prev;
          btn.classList.remove("is-done");
        }, 2000);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done).catch(() => {
          const ta = document.createElement("textarea");
          ta.value = text;
          ta.setAttribute("readonly", "");
          ta.style.position = "fixed";
          ta.style.left = "-9999px";
          document.body.appendChild(ta);
          ta.select();
          try {
            document.execCommand("copy");
            done();
          } finally {
            document.body.removeChild(ta);
          }
        });
        return;
      }
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.left = "-9999px";
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand("copy");
        done();
      } finally {
        document.body.removeChild(ta);
      }
    });
  });
})();

(function () {
  const form = document.querySelector("[data-booking-form]");
  if (!form) return;

  const dateInput = form.querySelector("[data-booking-date]");
  const slotSelect = form.querySelector("[data-booking-slot]");
  const subscribeCheckbox = form.querySelector("[data-booking-subscribe]");
  const status = form.querySelector("[data-booking-status]");
  const submitBtn = form.querySelector('button[type="submit"]');
  if (!dateInput || !slotSelect || !status || !submitBtn) return;

  function setStatus(message, type) {
    status.textContent = message || "";
    status.classList.remove("is-error", "is-success");
    if (type) status.classList.add(type);
  }

  function setSlots(slots) {
    slotSelect.innerHTML = "";
    if (!slots || !slots.length) {
      const option = document.createElement("option");
      option.value = "";
      option.textContent = "Свободных слотов нет";
      slotSelect.appendChild(option);
      return;
    }
    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = "Выберите время";
    slotSelect.appendChild(placeholder);
    slots.forEach((slot) => {
      const option = document.createElement("option");
      option.value = slot;
      option.textContent = slot;
      slotSelect.appendChild(option);
    });
  }

  async function loadSlots() {
    const date = dateInput.value;
    if (!date) {
      setSlots([]);
      slotSelect.firstElementChild.textContent = "Сначала выберите дату";
      return;
    }
    try {
      setStatus("Загружаю свободные слоты...", "");
      const res = await fetch("/api/slots?date=" + encodeURIComponent(date));
      const payload = await res.json();
      if (!res.ok) {
        setStatus(payload.error || "Не удалось получить слоты.", "is-error");
        setSlots([]);
        return;
      }
      setSlots(payload.slots || []);
      setStatus("", "");
    } catch (error) {
      setStatus("Сервер недоступен. Проверьте, что server.cjs запущен.", "is-error");
      setSlots([]);
    }
  }

  const now = new Date();
  const today = now.toISOString().slice(0, 10);
  dateInput.min = today;
  if (!dateInput.value) {
    dateInput.value = today;
  }
  loadSlots();
  dateInput.addEventListener("change", loadSlots);

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const formData = new FormData(form);
    const payload = {
      service: String(formData.get("service") || ""),
      master: String(formData.get("master") || ""),
      date: String(formData.get("visit-date") || ""),
      time: String(formData.get("slot") || ""),
      phone: String(formData.get("phone") || ""),
      subscribeTelegram: Boolean(subscribeCheckbox.checked),
    };

    if (!payload.time) {
      setStatus("Выберите свободный слот времени.", "is-error");
      return;
    }

    submitBtn.disabled = true;
    setStatus("Отправляю заявку...", "");

    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const response = await res.json();
      if (!res.ok) {
        setStatus(response.error || "Не удалось отправить заявку.", "is-error");
        if (res.status === 409) {
          await loadSlots();
        }
        return;
      }

      const bindLink = response.telegramBindUrl || "";
      const canBind = Boolean(payload.subscribeTelegram && bindLink);
      if (payload.subscribeTelegram && !bindLink) {
        setStatus(
          "Заявка принята. Для Telegram осталось задать TELEGRAM_BOT_USERNAME в окружении сервера.",
          "is-success"
        );
      } else if (canBind) {
        setStatus(
          "Заявка принята. Для привязки Telegram откройте ссылку: " + bindLink,
          "is-success"
        );
      } else {
        setStatus("Заявка отправлена. Администратор свяжется с вами.", "is-success");
      }
      form.reset();
      dateInput.value = today;
      await loadSlots();
    } catch (error) {
      setStatus("Ошибка сети. Попробуйте снова.", "is-error");
    } finally {
      submitBtn.disabled = false;
    }
  });
})();

/** Вкладки YouTube / VK у блока #studio-video; задайте URL embed из VK («Экспортировать»). */
(function () {
  const root = document.querySelector("[data-video-tabs]");
  if (!root) return;

  /** Пример: "https://vk.com/video_ext.php?oid=-123&id=456&hash=..." — задаётся в site-brain.js */
  const VK_VIDEO_EMBED_SRC =
    (typeof LuxeNails !== "undefined" &&
      LuxeNails.config &&
      LuxeNails.config.embeds &&
      LuxeNails.config.embeds.vkVideoSrc) ||
    "";

  const tabs = root.querySelectorAll("[data-video-tab]");
  const panels = root.querySelectorAll("[data-video-panel]");
  const vkWrap = root.querySelector(".video-embed--vk-wrap");
  const vkFrame = root.querySelector("[data-vk-embed-frame]");
  const vkPh = root.querySelector("[data-vk-placeholder]");

  function setVkState() {
    const has = Boolean(VK_VIDEO_EMBED_SRC && vkFrame);
    if (vkWrap) vkWrap.classList.toggle("is-empty", !has);
    if (vkPh) vkPh.hidden = has;
    if (vkFrame && has && !vkFrame.getAttribute("src")) {
      vkFrame.setAttribute("src", VK_VIDEO_EMBED_SRC);
    }
  }

  setVkState();

  function activate(key) {
    tabs.forEach((btn) => {
      const on = btn.getAttribute("data-video-tab") === key;
      btn.classList.toggle("is-active", on);
      btn.setAttribute("aria-selected", on ? "true" : "false");
    });
    panels.forEach((panel) => {
      const on = panel.getAttribute("data-video-panel") === key;
      panel.toggleAttribute("hidden", !on);
      panel.classList.toggle("is-active", on);
    });
    if (key === "vk") setVkState();
  }

  tabs.forEach((btn) => {
    btn.addEventListener("click", () => activate(btn.getAttribute("data-video-tab") || "yt"));
  });
})();

(function () {
  const nodes = document.querySelectorAll(
    ".section, .highlight, .master-card, .review-card, .gallery-item, .quick-book-card, .care-card"
  );
  if (!nodes.length) return;

  nodes.forEach((node) => {
    const isDirectionalSection = node.classList.contains("section") && node.hasAttribute("data-reveal");
    if (node.closest(".section[data-reveal]") && !isDirectionalSection) {
      return;
    }
    node.setAttribute("data-animate", "");
  });

  const animated = document.querySelectorAll("[data-animate]");

  function markVisible(el) {
    el.classList.add("is-visible");
  }

  if (!("IntersectionObserver" in window)) {
    animated.forEach((el) => markVisible(el));
    return;
  }

  const narrow =
    window.matchMedia && window.matchMedia("(max-width: 960px), (max-height: 520px)").matches;
  const observerOpts = narrow
    ? { threshold: 0, rootMargin: "0px 0px 12% 0px" }
    : { threshold: 0.12, rootMargin: "0px 0px -5% 0px" };

  const io = new IntersectionObserver(
    (entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        markVisible(entry.target);
        observer.unobserve(entry.target);
      });
    },
    observerOpts
  );

  function viewportHeight() {
    const vv = window.visualViewport;
    if (vv && typeof vv.height === "number" && vv.height > 0) {
      return vv.height;
    }
    return window.innerHeight || document.documentElement.clientHeight || 0;
  }

  /** Страховка: IO/WebView не срабатывает; якорь #… скроллит после первого кадра. */
  function flushVisibleInViewport() {
    const vh = viewportHeight();
    const slack = 120;
    animated.forEach((el) => {
      if (el.classList.contains("is-visible")) return;
      const r = el.getBoundingClientRect();
      if (r.bottom > -slack && r.top < vh + slack) {
        markVisible(el);
        io.unobserve(el);
      }
    });
  }

  let flushRaf = 0;
  function scheduleFlush() {
    if (flushRaf) return;
    flushRaf = window.requestAnimationFrame(() => {
      flushRaf = 0;
      flushVisibleInViewport();
    });
  }

  animated.forEach((node) => io.observe(node));

  const workGallery = document.getElementById("work-gallery");
  if (workGallery) {
    markVisible(workGallery);
    io.unobserve(workGallery);
  }

  requestAnimationFrame(() => {
    requestAnimationFrame(flushVisibleInViewport);
  });
  window.addEventListener("load", scheduleFlush, { once: true });
  window.addEventListener("scroll", scheduleFlush, { passive: true });
  window.addEventListener("resize", scheduleFlush, { passive: true });
  window.addEventListener("hashchange", scheduleFlush, { passive: true });
  window.addEventListener(
    "pageshow",
    (e) => {
      if (e.persisted) scheduleFlush();
    },
    { passive: true }
  );
  if (window.visualViewport) {
    window.visualViewport.addEventListener("resize", scheduleFlush, { passive: true });
    window.visualViewport.addEventListener("scroll", scheduleFlush, { passive: true });
  }
  window.addEventListener(
    "orientationchange",
    () => {
      requestAnimationFrame(() => requestAnimationFrame(flushVisibleInViewport));
    },
    { passive: true }
  );

  let burst = 0;
  const burstId = window.setInterval(() => {
    flushVisibleInViewport();
    if (++burst >= 14) window.clearInterval(burstId);
  }, 200);
})();

(function () {
  const progress = document.querySelector("[data-scroll-progress]");
  const bg = document.querySelector(".photo-bg");
  const floatingCta = document.querySelector("[data-floating-cta]");
  const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let displayRatio = 0;
  let displayParallax = 0;
  let visualsRaf = 0;

  function readScroll() {
    const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const y = Math.max(0, window.scrollY || window.pageYOffset || 0);
    return { y, ratio: Math.min(1, y / max), max };
  }

  function paintScrollVisuals() {
    const { y, ratio } = readScroll();
    if (reduceMotion) {
      displayRatio = ratio;
      displayParallax = y * 0.08;
    } else {
      const k = 0.55;
      displayRatio += (ratio - displayRatio) * k;
      const targetParallax = y * 0.08;
      displayParallax += (targetParallax - displayParallax) * k;
    }
    if (progress) {
      progress.style.transform = "scaleX(" + displayRatio + ")";
    }
    if (bg) {
      bg.style.transform = "translateY(" + Math.round(displayParallax) + "px)";
    }
    if (floatingCta) {
      floatingCta.classList.toggle("is-visible", y > 560);
    }
    if (
      !reduceMotion &&
      (Math.abs(ratio - displayRatio) > 0.002 || Math.abs(y * 0.08 - displayParallax) > 0.5)
    ) {
      visualsRaf = window.requestAnimationFrame(paintScrollVisuals);
    } else {
      visualsRaf = 0;
    }
  }

  function onScrollOrResize() {
    if (reduceMotion) {
      paintScrollVisuals();
      return;
    }
    if (!visualsRaf) {
      visualsRaf = window.requestAnimationFrame(paintScrollVisuals);
    }
  }

  window.addEventListener("scroll", onScrollOrResize, { passive: true });
  window.addEventListener("resize", onScrollOrResize);
  onScrollOrResize();
})();

(function () {
  const links = document.querySelectorAll('a[href^="#"]');
  if (!links.length) return;

  links.forEach((link) => {
    link.addEventListener("click", (e) => {
      const href = link.getAttribute("href") || "";
      if (!href || href === "#" || href === "#reviews-tab") return;
      const target = document.querySelector(href);
      if (!target) return;

      e.preventDefault();
      target.scrollIntoView({ behavior: "smooth", block: "start" });
      target.classList.remove("is-jump-target");
      window.requestAnimationFrame(() => target.classList.add("is-jump-target"));
      window.setTimeout(() => target.classList.remove("is-jump-target"), 950);
      if (history && history.replaceState) {
        history.replaceState(null, "", href);
      }
    });
  });
})();

(function () {
  const card = document.querySelector("[data-tilt-card]");
  if (!card) return;
  if (!window.matchMedia("(pointer:fine)").matches) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  card.addEventListener("mousemove", (e) => {
    const rect = card.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    const rotateY = (x - 0.5) * 5;
    const rotateX = (0.5 - y) * 4;
    card.style.transform = "perspective(900px) rotateX(" + rotateX.toFixed(2) + "deg) rotateY(" + rotateY.toFixed(2) + "deg)";
  });

  card.addEventListener("mouseleave", () => {
    card.style.transform = "";
  });
})();

(function () {
  const values = document.querySelectorAll("[data-countup]");
  if (!values.length || !("IntersectionObserver" in window)) return;

  function animateCount(el) {
    if (el.dataset.counted === "1") return;
    el.dataset.counted = "1";
    const target = Number(el.getAttribute("data-countup") || "0");
    const suffix = el.getAttribute("data-countup-suffix") || "";
    const hasDecimal = target % 1 !== 0;
    const duration = 900;
    const start = performance.now();

    function frame(now) {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      const value = target * eased;
      el.textContent = (hasDecimal ? value.toFixed(1) : Math.round(value)) + suffix;
      if (p < 1) window.requestAnimationFrame(frame);
    }

    window.requestAnimationFrame(frame);
  }

  const io = new IntersectionObserver(
    (entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        animateCount(entry.target);
        observer.unobserve(entry.target);
      });
    },
    { threshold: 0.5 }
  );

  values.forEach((el) => io.observe(el));
})();

(function () {
  const steps = document.querySelectorAll("[data-step-item]");
  if (!steps.length || !("IntersectionObserver" in window)) return;

  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        entry.target.classList.toggle("is-active", entry.isIntersecting && entry.intersectionRatio > 0.45);
      });
    },
    { threshold: [0.45, 0.75] }
  );

  steps.forEach((step) => io.observe(step));
})();

(function () {
  const imgs = document.querySelectorAll(".gallery-item__img");
  if (!imgs.length) return;
  imgs.forEach((img, idx) => {
    window.setTimeout(
      () => {
        img.classList.add("is-loaded");
      },
      220 + idx * 80
    );
  });
})();

(function () {
  const slider = document.querySelector("[data-ba-slider]");
  if (!slider) return;
  const range = slider.querySelector("[data-ba-range]");
  const overlay = slider.querySelector("[data-ba-overlay]");
  const handle = slider.querySelector("[data-ba-handle]");
  if (!range || !overlay || !handle) return;
  let isInteracted = false;
  let demoRafId = null;
  let demoStart = 0;

  function setSpot(x, y) {
    const clampedX = Math.max(8, Math.min(92, x));
    const clampedY = Math.max(10, Math.min(90, y));
    slider.style.setProperty("--ba-x", clampedX + "%");
    slider.style.setProperty("--ba-y", clampedY + "%");
    range.value = String(Math.round(clampedX));
  }

  function sync() {
    const v = Number(range.value || 50);
    setSpot(v, 50);
  }

  function stopDemo() {
    if (demoRafId !== null) {
      window.cancelAnimationFrame(demoRafId);
      demoRafId = null;
    }
  }

  function demoFrame(ts) {
    if (isInteracted) return;
    if (!demoStart) demoStart = ts;
    const t = (ts - demoStart) / 1000;
    const x = 50 + Math.sin(t * 0.9) * 28;
    const y = 50 + Math.cos(t * 1.25) * 20;
    setSpot(x, y);
    if (t < 6.5) {
      demoRafId = window.requestAnimationFrame(demoFrame);
    }
  }

  function beginDemoWhenVisible() {
    if (!("IntersectionObserver" in window)) {
      demoRafId = window.requestAnimationFrame(demoFrame);
      return;
    }
    const io = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting || isInteracted) return;
          demoRafId = window.requestAnimationFrame(demoFrame);
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.45 }
    );
    io.observe(slider);
  }

  function handlePointer(clientX, clientY) {
    const rect = slider.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * 100;
    const y = ((clientY - rect.top) / rect.height) * 100;
    setSpot(x, y);
  }

  range.addEventListener("input", () => {
    isInteracted = true;
    stopDemo();
    sync();
  });

  slider.addEventListener("mousemove", (e) => {
    isInteracted = true;
    stopDemo();
    handlePointer(e.clientX, e.clientY);
  });

  slider.addEventListener(
    "touchmove",
    (e) => {
      const touch = e.touches && e.touches[0];
      if (!touch) return;
      isInteracted = true;
      stopDemo();
      handlePointer(touch.clientX, touch.clientY);
    },
    { passive: true }
  );

  sync();
  beginDemoWhenVisible();
})();

(function () {
  const lightbox = document.querySelector("[data-lightbox]");
  if (!lightbox) return;
  const image = lightbox.querySelector("[data-lightbox-image]");
  const caption = lightbox.querySelector("[data-lightbox-caption]");
  const closeBtns = lightbox.querySelectorAll("[data-lightbox-close]");
  const triggers = document.querySelectorAll("[data-gallery-open]");
  if (!image || !caption || !triggers.length) return;

  function open(node) {
    const img = node.querySelector(".gallery-item__img");
    const text = node.querySelector("figcaption");
    if (!img || !text) return;
    image.style.backgroundImage = window.getComputedStyle(img).backgroundImage;
    caption.textContent = text.textContent || "";
    lightbox.classList.add("is-open");
    lightbox.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  }

  function close() {
    lightbox.classList.remove("is-open");
    lightbox.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  }

  triggers.forEach((node) => {
    node.addEventListener("click", () => open(node));
    node.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        open(node);
      }
    });
  });

  closeBtns.forEach((btn) => btn.addEventListener("click", close));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && lightbox.classList.contains("is-open")) close();
  });
})();

(function () {
  const sections = document.querySelectorAll(".section");
  sections.forEach((section) => {
    const items = section.querySelectorAll(
      ".gallery-item, .master-card, .review-card, .quick-book-card, .visit-steps__item, .price-list li"
    );
    items.forEach((item, index) => {
      item.style.transitionDelay = Math.min(index * 45, 260) + "ms";
    });
  });
})();

(function () {
  const modal = document.querySelector("[data-promo-modal]");
  if (!modal) return;
  if (document.body.classList.contains("page-sub")) return;

  const closeBtns = modal.querySelectorAll("[data-promo-close]");

  function openModal() {
    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  }

  function closeModal() {
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  }

  closeBtns.forEach((btn) => btn.addEventListener("click", closeModal));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modal.classList.contains("is-open")) closeModal();
  });

  window.setTimeout(openModal, 1500);
})();
