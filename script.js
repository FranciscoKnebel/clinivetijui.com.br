(function () {
  var buttons = document.querySelectorAll("[data-map-embed]");

  Array.prototype.forEach.call(buttons, function (button) {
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
    });
  });
})();
