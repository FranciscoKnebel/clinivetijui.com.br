(function () {
  "use strict";

  // ID de medição do GA4 (Google Analytics > Administrador > Fluxos de dados).
  var GA_MEASUREMENT_ID = "G-VC1H3NBJ1R";
  var STORAGE_KEY = "clinivet-cookie-consent";

  var banner = document.querySelector("[data-cookie-banner]");
  var acceptButton = document.querySelector("[data-cookie-accept]");
  var rejectButton = document.querySelector("[data-cookie-reject]");
  var settingsButton = document.querySelector("[data-cookie-settings]");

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
    document.body.classList.add("has-cookie-banner");
  }

  function hideBanner() {
    if (!banner) {
      return;
    }
    banner.hidden = true;
    document.body.classList.remove("has-cookie-banner");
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
    settingsButton.addEventListener("click", function () {
      forgetChoice();
      revokeAnalytics();
      showBanner();
      if (acceptButton) {
        acceptButton.focus();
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

  function trackEvent(name, params) {
    if (typeof window.gtag !== "function") {
      return;
    }
    window.gtag("event", name, params);
  }

  // Mede cliques de contato; só envia depois do consentimento, quando gtag existe.
  document.addEventListener(
    "click",
    function (event) {
      var target = event.target;
      if (!target || typeof target.closest !== "function") {
        return;
      }

      var link = target.closest("a, button");
      if (!link) {
        return;
      }

      var href = link.getAttribute("href") || "";
      var location = link.getAttribute("data-ga-location") || "unknown";

      if (href.indexOf("tel:") === 0) {
        trackEvent("contact_phone", { link_location: location });
        return;
      }

      if (href.indexOf("https://wa.me/") === 0 || href.indexOf("https://api.whatsapp.com/") === 0) {
        trackEvent("contact_whatsapp", { link_location: location });
        return;
      }

      if (href.indexOf("facebook.com") !== -1) {
        trackEvent("social_click", { link_location: location, network: "facebook" });
        return;
      }

      if (href.indexOf("instagram.com") !== -1) {
        trackEvent("social_click", { link_location: location, network: "instagram" });
        return;
      }

      if (link.getAttribute("data-ga-event") === "map_load") {
        trackEvent("map_load", { link_location: location });
      }
    },
    true
  );
})();
