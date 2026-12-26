(function () {
  var toggle = document.querySelector(".menu-toggle");
  var menu = document.getElementById("menu");

  toggle.hidden = false;
  toggle.addEventListener("click", function () {
    var expanded = toggle.getAttribute("aria-expanded") === "true";
    toggle.setAttribute("aria-expanded", String(!expanded));
  });

  menu.addEventListener("click", function () {
    toggle.setAttribute("aria-expanded", "false");
  });

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && (toggle.contains(event.target) || menu.contains(event.target)) &&
        toggle.getAttribute("aria-expanded") === "true") {
      toggle.setAttribute("aria-expanded", "false");
      toggle.focus();
    }
  });

  var serviceForm = document.querySelector(".service-form");

  function previewMessage() {
    serviceForm.querySelector("output").value = serviceForm.elements.namedItem("text").value;
  }

  if (serviceForm) {
    serviceForm.addEventListener("change", previewMessage);
    window.addEventListener("pageshow", previewMessage);
    previewMessage();
  }

  var buttons = document.querySelectorAll("[data-map-embed]");

  Array.prototype.forEach.call(buttons, function (button) {
    button.hidden = false;
    button.addEventListener("click", function () {
      var previous = button.parentElement.querySelector("iframe");
      if (previous) previous.remove();
      var iframe = document.createElement("iframe");
      iframe.src = button.getAttribute("data-map-embed");
      iframe.width = "600";
      iframe.height = "450";
      iframe.loading = "lazy";
      iframe.referrerPolicy = "strict-origin-when-cross-origin";
      iframe.allowFullscreen = true;
      iframe.title = "Localização da Clinivet no Google Maps";
      iframe.className = "map-embed__frame";
      button.className = "map-retry";
      button.textContent = "Recarregar mapa";
      button.after(iframe);
    });
  });

  var instagram = document.querySelector(".instagram");
  if (instagram) {
    var showPosts = instagram.querySelector("button");
    var feed = document.getElementById("instagram-feed");
    var profile = feed.querySelector("a");
    var loading = feed.querySelector("[role=status]");
    var frame;
    var loadingTimer;

    // O perfil informa sua altura ao carregar as fotos e ao mudar de largura.
    function resizeProfile(event) {
      if (event.origin !== profile.origin || event.source !== frame.contentWindow) return;
      var message;
      try {
        message = JSON.parse(event.data);
      } catch (error) {
        return;
      }
      if (!message || message.type !== "MEASURE" || !message.details) return;
      var height = message.details.height;
      if (Number.isFinite(height) && height > 0 && height <= 1200) {
        window.clearTimeout(loadingTimer);
        loading.textContent = "";
        frame.height = Math.ceil(height);
        frame.inert = false;
      }
    }

    instagram.hidden = false;
    showPosts.addEventListener("click", function () {
      var open = feed.hidden;
      feed.hidden = !open;
      showPosts.setAttribute("aria-expanded", String(open));
      showPosts.querySelector("span").textContent = open ? "Ocultar publicações" : "Ver publicações";
      if (!open) {
        window.clearTimeout(loadingTimer);
        window.removeEventListener("message", resizeProfile);
        frame.remove();
        loading.textContent = "";
        return;
      }

      loading.textContent = "Carregando publicações…";
      loadingTimer = window.setTimeout(function () {
        loading.textContent = "As publicações ainda não carregaram. Você pode acessar o perfil pelo link abaixo.";
      }, 8000);
      frame = document.createElement("iframe");
      frame.inert = true;
      frame.title = "Publicações de @clinivetijui no Instagram";
      frame.referrerPolicy = "no-referrer";
      frame.src = new URL("embed/", profile.href).href;
      window.addEventListener("message", resizeProfile);
      feed.insertBefore(frame, profile);
    });
  }

  var copy = document.querySelector(".copy-address");
  if (copy) {
    var address = document.getElementById("clinic-address");
    var status = copy.querySelector("[role=status]");
    var clearStatus;

    copy.hidden = false;
    copy.querySelector("button").addEventListener("click", async function () {
      window.clearTimeout(clearStatus);
      try {
        await navigator.clipboard.writeText(address.innerText.replace(/\n/g, ", "));
        status.textContent = "Copiado!";
        clearStatus = window.setTimeout(function () {
          status.textContent = "";
        }, 3500);
      } catch (error) {
        // O navegador pode bloquear a área de transferência.
        window.getSelection().selectAllChildren(address);
        status.textContent = "Endereço selecionado. Use a opção Copiar do seu dispositivo.";
      }
    });
  }
})();
