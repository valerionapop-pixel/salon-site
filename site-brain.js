/**
 * «Мозг» сайта Luxe Nails: единая конфигурация, маршруты секций и лёгкий API.
 * Меняйте значения здесь — поведение подхватит script.js.
 */
(function (global) {
  const cfg = {
    site: {
      name: "Luxe Nails",
      locale: "ru-RU",
      /** Должен совпадать с origin в meta canonical / og:url при выкладке */
      origin: "https://luxenails.example",
    },
    slider: {
      /** Интервал автолистания героя (мс) */
      autoplayMs: 4000,
    },
    ui: {
      /** Порог прокрутки для кнопки «наверх» (px) */
      backToTopVisibleAfterPx: 420,
    },
    embeds: {
      /**
       * VK Video: полный URL embed из «Экспортировать» (video_ext.php…).
       * Пустая строка — показывается заглушка в вкладке VK.
       */
      vkVideoSrc: "",
    },
    promo: {
      /** Запасной код, если в разметке #lead-promo-code пусто */
      defaultCode: "HELLO-LUXE",
    },
    /**
     * Канонический список секций (якоря в навигации и контенте).
     * Используется для документации и LuxeNails.goTo("work-gallery").
     */
    sections: [
      { id: "booking", label: "Запись" },
      { id: "portfolio", label: "Портфолио" },
      { id: "work-gallery", label: "Работы" },
      { id: "gallery-reviews", label: "Отзывы" },
      { id: "prices", label: "Цены" },
      { id: "gift-cards", label: "Сертификаты" },
      { id: "loyalty", label: "Лояльность" },
      { id: "masters", label: "Мастера" },
      { id: "studio-tour", label: "Студия" },
      { id: "studio-video", label: "Видео" },
      { id: "master-certs", label: "Сертификаты мастеров" },
      { id: "visit-flow", label: "Визит" },
      { id: "quick-book", label: "Быстрая запись" },
      { id: "route", label: "Как добраться" },
      { id: "about", label: "О студии" },
      { id: "reviews-tab", label: "Отзывы (вкладка)" },
      { id: "first-visit-gift", label: "Подарок" },
    ],
  };

  function goTo(sectionId, options) {
    const id = String(sectionId || "").replace(/^#/, "");
    if (!id) return false;
    const el = document.getElementById(id);
    if (!el) return false;
    const behavior = options && options.instant ? "auto" : "smooth";
    el.scrollIntoView({ behavior, block: options && options.block ? options.block : "start" });
    return true;
  }

  function sectionIds() {
    return cfg.sections.map(function (s) {
      return s.id;
    });
  }

  const LuxeNails = {
    version: "1.0.0",
    config: cfg,
    goTo: goTo,
    sectionIds: sectionIds,
  };

  global.LuxeNails = LuxeNails;

  document.documentElement.classList.add("js-luxe-ready");
})(typeof window !== "undefined" ? window : this);
