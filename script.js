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
    if (event.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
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
      var iframe = document.createElement("iframe");
      iframe.src = button.getAttribute("data-map-embed");
      iframe.width = "600";
      iframe.height = "450";
      iframe.loading = "lazy";
      iframe.referrerPolicy = "strict-origin-when-cross-origin";
      iframe.allowFullscreen = true;
      iframe.title = "Localização da Clinivet no Google Maps";
      iframe.className = "map-embed__frame";
      button.replaceWith(iframe);
      iframe.focus();
    });
  });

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
