(function () {
  "use strict";

  // ID de medição do GA4 (Google Analytics > Administrador > Fluxos de dados).
  var GA_MEASUREMENT_ID = "G-VC1H3NBJ1R";
  var configured = false;

  function hasValidId() {
    return /^G-[A-Z0-9]{6,}$/.test(GA_MEASUREMENT_ID) && GA_MEASUREMENT_ID !== "G-XXXXXXXXXX";
  }

  function loadAnalytics() {
    if (!hasValidId()) {
      console.info("[analytics] Defina o ID de medição do GA4 em analytics.js.");
      return;
    }

    window["ga-disable-" + GA_MEASUREMENT_ID] = false;
    if (configured) {
      window.gtag("consent", "update", { analytics_storage: "granted" });
    } else {
      configureAnalytics();
    }

    // Uma nova tentativa reutiliza a fila criada no primeiro aceite.
    if (document.querySelector("script[data-ga4]")) return;
    var script = document.createElement("script");
    script.async = true;
    script.dataset.ga4 = "true";
    script.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(GA_MEASUREMENT_ID);
    script.addEventListener("error", function () {
      script.remove();
    });
    document.head.appendChild(script);
  }

  function configureAnalytics() {
    configured = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () {
      window.dataLayer.push(arguments);
    };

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

  document.addEventListener("clinivet:consent", function (event) {
    if (event.detail === "granted") {
      loadAnalytics();
    } else {
      revokeAnalytics();
    }
  });
})();
