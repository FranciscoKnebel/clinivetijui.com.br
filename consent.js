(function () {
  "use strict";

  var storageKey = "clinivet-cookie-consent";
  var banner = document.querySelector("[data-cookie-banner]");
  if (!banner) return;

  var choice;
  var unsaved = false;
  var dialog = document.createElement("dialog");
  dialog.className = "cookie-preferences";
  dialog.setAttribute("aria-labelledby", "cookie-title");
  dialog.setAttribute("aria-describedby", "cookie-description cookie-choice");
  dialog.innerHTML = `
    <h2 id="cookie-title" tabindex="-1">Preferências de cookies</h2>
    <p id="cookie-description">Você permite o uso de cookies do Google Analytics para medir a audiência do site?</p>
    <p id="cookie-choice" aria-live="polite"></p>
    <form method="dialog">
      <div class="cookie-actions">
        <button class="button button--outline" type="submit" value="denied" autofocus>Recusar</button>
        <button class="button" type="submit" value="granted">Aceitar</button>
      </div>
      <button class="cookie-cancel" type="submit" value="cancel">Fechar sem alterar</button>
    </form>`;
  if (typeof dialog.showModal === "function") document.body.appendChild(dialog);

  function readStorage(area) {
    try {
      return window[area].getItem(storageKey);
    } catch (error) {
      return null;
    }
  }

  function writeStorage(area, value) {
    try {
      if (value === null) window[area].removeItem(storageKey);
      else window[area].setItem(storageKey, value);
      return true;
    } catch (error) {
      return false;
    }
  }

  function restoreChoice() {
    unsaved = false;
    var deniedInTab = readStorage("sessionStorage") === "denied";
    applyChoice(deniedInTab ? "denied" : readStorage("localStorage"));
  }

  function applyChoice(value) {
    var previous = choice;
    choice = value === "granted" || value === "denied" ? value : null;
    banner.hidden = choice !== null;
    var status = "Você ainda não definiu uma preferência.";
    if (choice === "granted") status = "Você aceitou os cookies de análise.";
    if (choice === "denied") status = "Você recusou os cookies de análise.";
    if (unsaved) status += " Não foi possível salvar a preferência. Confira sua escolha ao abrir outra página.";
    dialog.querySelector("#cookie-choice").textContent = status;
    dialog.querySelector(".cookie-cancel").textContent = unsaved ? "Fechar" : "Fechar sem alterar";

    if (previous !== choice) {
      document.dispatchEvent(new CustomEvent("clinivet:consent", { detail: choice }));
    }
  }

  function openPreferences() {
    if (typeof dialog.showModal !== "function") {
      banner.hidden = false;
      banner.querySelector("[data-cookie-reject]").focus();
      return;
    }
    if (!dialog.open) dialog.showModal();
    if (dialog.scrollHeight > dialog.clientHeight) {
      dialog.querySelector("h2").focus({ preventScroll: true });
      dialog.scrollTop = 0;
    }
  }

  function decide(value) {
    unsaved = !writeStorage("localStorage", value);
    if (!unsaved) {
      writeStorage("sessionStorage", null);
    } else if (value === "denied" && !writeStorage("localStorage", null)) {
      // Se o aceite antigo nem puder ser apagado, priorize a recusa nesta aba.
      writeStorage("sessionStorage", "denied");
    }
    applyChoice(value);
    if (unsaved) {
      if (typeof dialog.showModal === "function") openPreferences();
      else window.alert(dialog.querySelector("#cookie-choice").textContent);
    }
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
      openPreferences();
    });
  });

  dialog.addEventListener("submit", function (event) {
    var value = event.submitter && event.submitter.value;
    if (value === "granted" || value === "denied") {
      decide(value);
      if (unsaved) event.preventDefault();
    }
  });
  restoreChoice();
  window.addEventListener("storage", function (event) {
    if (event.key === storageKey || event.key === null) restoreChoice();
  });
  window.addEventListener("pageshow", function (event) {
    if (event.persisted && !(unsaved && choice === "denied")) restoreChoice();
  });

  // Reserve a altura real do aviso ao navegar com o teclado ou ampliar o texto.
  if (window.ResizeObserver) {
    new ResizeObserver(function () {
      document.documentElement.style.setProperty("--banner-height", banner.offsetHeight + "px");
      if (!banner.hidden) keepFocusVisible(document.activeElement);
    }).observe(banner);
  }

  // Alguns navegadores não rolam a página se o controle já estiver parcialmente visível.
  function keepFocusVisible(control) {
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
  }
  document.addEventListener("focusin", function (event) {
    keepFocusVisible(event.target);
  });
})();
