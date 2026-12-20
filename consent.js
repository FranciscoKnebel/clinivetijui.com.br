(function () {
  "use strict";

  var storageKey = "clinivet-cookie-consent";
  var banner = document.querySelector("[data-cookie-banner]");
  if (!banner) return;

  var choice;
  var dialog = document.createElement("dialog");
  dialog.className = "cookie-preferences";
  dialog.setAttribute("aria-labelledby", "cookie-title");
  dialog.setAttribute("aria-describedby", "cookie-description cookie-choice");
  dialog.innerHTML = `
    <h2 id="cookie-title">Preferências de cookies</h2>
    <p id="cookie-description">Você permite o uso de cookies do Google Analytics para medir a audiência do site?</p>
    <p id="cookie-choice" aria-live="polite"></p>
    <form method="dialog">
      <div class="cookie-actions">
        <button class="button button--outline" type="submit" value="denied">Recusar</button>
        <button class="button" type="submit" value="granted">Aceitar</button>
      </div>
      <button class="cookie-cancel" type="submit" value="cancel">Fechar sem alterar</button>
    </form>`;
  if (typeof dialog.showModal === "function") document.body.appendChild(dialog);

  function readChoice() {
    try {
      return window.localStorage.getItem(storageKey);
    } catch (error) {
      return choice;
    }
  }

  function applyChoice(value) {
    var previous = choice;
    choice = value === "granted" || value === "denied" ? value : null;
    banner.hidden = choice !== null;
    var status = "Você ainda não definiu uma preferência.";
    if (choice === "granted") status = "Você aceitou os cookies de análise.";
    if (choice === "denied") status = "Você recusou os cookies de análise.";
    dialog.querySelector("#cookie-choice").textContent = status;

    if (previous !== choice) {
      document.dispatchEvent(new CustomEvent("clinivet:consent", { detail: choice }));
    }
  }

  function decide(value) {
    try {
      window.localStorage.setItem(storageKey, value);
    } catch (error) {
      // Sem armazenamento local, mantenha a escolha durante esta visita.
    }
    applyChoice(value);
  }

  banner.querySelector("[data-cookie-accept]").addEventListener("click", function () {
    decide("granted");
  });
  banner.querySelector("[data-cookie-reject]").addEventListener("click", function () {
    decide("denied");
  });

  document.querySelectorAll("[data-cookie-settings]").forEach(function (button) {
    button.hidden = false;
    button.addEventListener("click", function () {
      button.focus({ preventScroll: true });
      if (typeof dialog.showModal !== "function") {
        banner.hidden = false;
        banner.querySelector("[data-cookie-reject]").focus();
        return;
      }
      dialog.showModal();
    });
  });

  dialog.addEventListener("submit", function (event) {
    var value = event.submitter && event.submitter.value;
    if (value === "granted" || value === "denied") decide(value);
  });
  applyChoice(readChoice());
  window.addEventListener("storage", function (event) {
    if (event.key === storageKey || event.key === null) applyChoice(readChoice());
  });
  window.addEventListener("pageshow", function (event) {
    if (event.persisted) applyChoice(readChoice());
  });

  // Reserve a altura real do aviso ao navegar com o teclado ou ampliar o texto.
  if (window.ResizeObserver) {
    new ResizeObserver(function () {
      document.documentElement.style.setProperty("--banner-height", banner.offsetHeight + "px");
    }).observe(banner);
  }

  // Alguns navegadores não rolam a página se o controle já estiver parcialmente visível.
  document.addEventListener("focusin", function (event) {
    var control = event.target;
    if (dialog.open || banner.contains(control) || !control.matches(":focus-visible")) {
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
})();
