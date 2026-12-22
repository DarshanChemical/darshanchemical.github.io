/* Darshan Chemicals: small progressive-enhancement script.
   The site works without JS (nav shows, form posts normally). */
(function () {
  document.documentElement.classList.remove("js-off");

  // Mobile navigation toggle
  var toggle = document.querySelector(".nav-toggle");
  var nav = document.getElementById("site-nav");
  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      var open = toggle.getAttribute("aria-expanded") === "true";
      toggle.setAttribute("aria-expanded", String(!open));
      nav.classList.toggle("is-open", !open);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && nav.classList.contains("is-open")) {
        nav.classList.remove("is-open");
        toggle.setAttribute("aria-expanded", "false");
        toggle.focus();
      }
    });
  }

  // Footer year
  document.querySelectorAll("[data-year]").forEach(function (el) {
    el.textContent = new Date().getFullYear();
  });

  // Analytics hooks (only fire if GA4 is installed)
  function track(name, params) {
    if (typeof window.gtag === "function") window.gtag("event", name, params || {});
  }
  document.querySelectorAll('a[href^="https://wa.me/"]').forEach(function (a) {
    a.addEventListener("click", function () { track("whatsapp_click", { link_url: a.href }); });
  });
  document.querySelectorAll('a[href^="tel:"]').forEach(function (a) {
    a.addEventListener("click", function () { track("phone_click"); });
  });

  // Quote form: submit with fetch, show accessible status
  var form = document.getElementById("quote-form");
  if (!form) return;
  var status = document.getElementById("form-status");
  var button = form.querySelector('button[type="submit"]');

  form.addEventListener("submit", function (e) {
    e.preventDefault();

    // Native validation first, then mark invalid fields for screen readers
    var firstInvalid = null;
    form.querySelectorAll("input, select, textarea").forEach(function (f) {
      if (f.classList.contains("hp-input")) return;
      var bad = !f.checkValidity();
      f.setAttribute("aria-invalid", bad ? "true" : "false");
      if (bad && !firstInvalid) firstInvalid = f;
    });
    if (firstInvalid) {
      status.className = "form-status err";
      status.textContent = "Please fill in the highlighted fields.";
      firstInvalid.focus();
      return;
    }

    var key = form.querySelector('[name="access_key"]').value;
    if (!key || key.indexOf("YOUR_") === 0) {
      // No email key yet: open WhatsApp with the enquiry filled in
      var labels = { name: "Name", company: "Company", phone: "Phone", email: "Email", grade: "Grade", quantity: "Quantity", delivery_location: "Deliver to", frequency: "Frequency", message: "Details" };
      var lines = ["New silica gel enquiry"];
      Object.keys(labels).forEach(function (n) {
        var v = form.elements[n].value.trim();
        if (v) lines.push(labels[n] + ": " + v);
      });
      var url = "https://wa.me/919714196960?text=" + encodeURIComponent(lines.join("\n"));
      track("generate_lead", { grade: form.elements.grade.value, quantity: form.elements.quantity.value });
      status.className = "form-status ok";
      status.textContent = "Your enquiry is ready in WhatsApp. Press Send there to reach us. ";
      var link = document.createElement("a");
      link.href = url;
      link.textContent = "Open WhatsApp";
      status.appendChild(link);
      window.open(url, "_blank", "noopener");
      return;
    }

    button.disabled = true;
    button.textContent = "Sending…";
    status.className = "form-status";
    status.textContent = "";

    fetch(form.action, {
      method: "POST",
      headers: { Accept: "application/json" },
      body: new FormData(form)
    })
      .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, d: d }; }); })
      .then(function (res) {
        if (!res.ok || res.d.success === false) throw new Error(res.d.message || "Failed");
        track("generate_lead", {
          grade: form.grade.value,
          quantity: form.quantity.value
        });
        window.location.href = form.dataset.thanks || "/thank-you.html";
      })
      .catch(function () {
        status.className = "form-status err";
        status.textContent = "Sorry, your enquiry could not be sent. Please call or WhatsApp us. We reply the same working day.";
        button.disabled = false;
        button.textContent = "Request quote";
      });
  });
})();
