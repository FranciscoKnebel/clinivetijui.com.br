(function () {
  "use strict";

  // ID de medição do GA4 (Google Analytics > Administrador > Fluxos de dados).
  var GA_MEASUREMENT_ID = "G-VC1H3NBJ1R";
  var STORAGE_KEY = "clinivet-cookie-consent";

  var banner = document.querySelector("[data-cookie-banner]");
  var acceptButton = document.querySelector("[data-cookie-accept]");
  var rejectButton = document.querySelector("[data-cookie-reject]");
  var settingsButton = document.querySelector("[data-cookie-settings]");
  var returnToSettings = false;

  function readChoice() {
    try {
      return window.localStorage.getItem(STORAGE_KEY);
    } catch (error) {
      return null;
    }
  }

  function saveChoice(choice) {
    try {
      window.localStorage.setItem(STORAGE_KEY, choice);
    } catch (error) {
      // Sem localStorage a escolha vale apenas para esta página.
    }
  }

  function forgetChoice() {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch (error) {
      // Ignora navegadores com armazenamento bloqueado.
    }
  }

  function hasValidId() {
    return /^G-[A-Z0-9]{6,}$/.test(GA_MEASUREMENT_ID) && GA_MEASUREMENT_ID !== "G-XXXXXXXXXX";
  }

  function loadAnalytics() {
    if (!hasValidId()) {
      console.info("[analytics] Defina o ID de medição do GA4 em analytics.js.");
      return;
    }

    if (!document.querySelector("script[data-ga4]")) {
      var script = document.createElement("script");
      script.async = true;
      script.dataset.ga4 = "true";
      script.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(GA_MEASUREMENT_ID);
      document.head.appendChild(script);
    }

    window.dataLayer = window.dataLayer || [];
    window.gtag = function () {
      window.dataLayer.push(arguments);
    };

    window["ga-disable-" + GA_MEASUREMENT_ID] = false;
    window.gtag("consent", "default", {
      ad_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied",
      analytics_storage: "denied",
    });
    window.gtag("consent", "update", { analytics_storage: "granted" });
    window.gtag("js", new Date());
    window.gtag("config", GA_MEASUREMENT_ID);
  }

  function revokeAnalytics() {
    if (!hasValidId()) {
      return;
    }
    window["ga-disable-" + GA_MEASUREMENT_ID] = true;
    if (typeof window.gtag === "function") {
      window.gtag("consent", "update", { analytics_storage: "denied" });
    }
  }

  function showBanner() {
    if (!banner) {
      return;
    }
    banner.hidden = false;
  }

  function hideBanner() {
    if (!banner) {
      return;
    }
    var restoreFocus = returnToSettings && banner.contains(document.activeElement);
    banner.hidden = true;
    returnToSettings = false;
    if (restoreFocus) {
      settingsButton.focus();
    }
  }

  function decide(choice) {
    saveChoice(choice);
    hideBanner();
    if (choice === "granted") {
      loadAnalytics();
    } else {
      revokeAnalytics();
    }
  }

  if (!banner) {
    return;
  }

  // Reserve a altura real do aviso ao navegar com o teclado ou ampliar o texto.
  if (window.ResizeObserver) {
    new ResizeObserver(function () {
      document.documentElement.style.setProperty("--banner-height", banner.offsetHeight + "px");
    }).observe(banner);
  }

  // Alguns navegadores não rolam a página se o controle já estiver parcialmente visível.
  document.addEventListener("focusin", function (event) {
    var control = event.target;
    if (banner.contains(control) || !control.matches(":focus-visible")) {
      return;
    }
    var rootStyle = getComputedStyle(document.documentElement);
    var top = parseFloat(rootStyle.scrollPaddingTop);
    var bottom = window.innerHeight - parseFloat(rootStyle.scrollPaddingBottom);
    var rect = control.getBoundingClientRect();
    if (rect.height <= bottom - top && (rect.bottom > bottom || rect.top < top)) {
      control.scrollIntoView({ block: "center" });
    }
  });

  var choice = readChoice();
  if (choice === "granted") {
    loadAnalytics();
  } else if (choice !== "denied") {
    showBanner();
  }

  if (acceptButton) {
    acceptButton.addEventListener("click", function () {
      decide("granted");
    });
  }

  if (rejectButton) {
    rejectButton.addEventListener("click", function () {
      decide("denied");
    });
  }

  if (settingsButton) {
    settingsButton.hidden = false;
    settingsButton.addEventListener("click", function () {
      returnToSettings = true;
      forgetChoice();
      revokeAnalytics();
      showBanner();
      if (rejectButton) {
        rejectButton.focus();
      }
    });
  }

  // Mantém as outras abas abertas em sincronia com a escolha salva.
  window.addEventListener("storage", function (event) {
    if (event.key !== null && event.key !== STORAGE_KEY) {
      return;
    }

    if (event.newValue === "granted") {
      hideBanner();
      loadAnalytics();
      return;
    }

    revokeAnalytics();

    if (event.newValue === "denied") {
      hideBanner();
    } else {
      showBanner();
    }
  });
})();
