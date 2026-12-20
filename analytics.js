(function () {
  "use strict";

  // ID de medição do GA4 (Google Analytics > Administrador > Fluxos de dados).
  var GA_MEASUREMENT_ID = "G-VC1H3NBJ1R";

  function hasValidId() {
    return /^G-[A-Z0-9]{6,}$/.test(GA_MEASUREMENT_ID) && GA_MEASUREMENT_ID !== "G-XXXXXXXXXX";
  }

  function loadAnalytics() {
    if (!hasValidId()) {
      console.info("[analytics] Defina o ID de medição do GA4 em analytics.js.");
      return;
    }

    window["ga-disable-" + GA_MEASUREMENT_ID] = false;
    if (document.querySelector("script[data-ga4]")) {
      window.gtag("consent", "update", { analytics_storage: "granted" });
      return;
    }

    var script = document.createElement("script");
    script.async = true;
    script.dataset.ga4 = "true";
    script.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(GA_MEASUREMENT_ID);
    document.head.appendChild(script);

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
