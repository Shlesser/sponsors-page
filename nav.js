// Site navigation — one shared script for every page.
// Phone: the hamburger opens a full-screen menu (tap again / X / Escape /
// any menu link closes it). The three group parents (About, The Movement,
// THE REAL Hub) are BUTTONS: tapping one expands its group in place and
// never navigates. Desktop menus also open on hover/focus-within via CSS;
// this click toggle covers touch laptops and keyboards. No dependencies.
(function () {
  var nav = document.querySelector("nav.site-nav");
  if (!nav) return;
  var toggle = nav.querySelector(".nav-toggle");
  var drops = Array.prototype.slice.call(nav.querySelectorAll(".drop"));

  function closeDrops(except) {
    drops.forEach(function (d) {
      if (d === except) return;
      d.classList.remove("open");
      var b = d.querySelector(".drop-btn");
      if (b) b.setAttribute("aria-expanded", "false");
    });
  }
  function closeMenu() {
    nav.classList.remove("menu-open");
    if (toggle) {
      toggle.setAttribute("aria-expanded", "false");
      toggle.setAttribute("aria-label", "Open menu");
    }
    document.body.style.overflow = "";
    closeDrops(null);
  }

  if (toggle) {
    toggle.addEventListener("click", function () {
      var open = nav.classList.toggle("menu-open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
      document.body.style.overflow = open ? "hidden" : "";
      if (!open) closeDrops(null);
    });
  }

  drops.forEach(function (d) {
    var btn = d.querySelector(".drop-btn");
    if (!btn) return;
    btn.addEventListener("click", function () {
      var willOpen = !d.classList.contains("open");
      closeDrops(d);
      d.classList.toggle("open", willOpen);
      btn.setAttribute("aria-expanded", willOpen ? "true" : "false");
    });
    // Hover intent (desktop): a click-opened menu does not vanish the
    // moment the pointer slips — it closes only after the pointer has
    // been gone for a forgiving beat. Moving back in cancels the close.
    var closeTimer = null;
    d.addEventListener("mouseenter", function () {
      if (closeTimer) { clearTimeout(closeTimer); closeTimer = null; }
    });
    d.addEventListener("mouseleave", function () {
      if (closeTimer) clearTimeout(closeTimer);
      closeTimer = setTimeout(function () {
        d.classList.remove("open");
        btn.setAttribute("aria-expanded", "false");
        closeTimer = null;
      }, 350);
    });
  });

  nav.querySelectorAll(".links a").forEach(function (a) {
    a.addEventListener("click", function () {
      if (nav.classList.contains("menu-open")) closeMenu();
    });
  });

  document.addEventListener("click", function (e) {
    if (!nav.contains(e.target)) closeDrops(null);
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      closeDrops(null);
      if (nav.classList.contains("menu-open")) closeMenu();
    }
  });
})();

/* Stay informed (stayinformed build, Dec 3, 2026): every .stay-form
   on the page — the home section and the footer capture are the same
   form — posts to this site's /api/stay-informed, which forwards the
   signup to the CRM. The checks mirror the server's, in field order,
   with the same gentle messages; the server stays the final
   authority. On success the form is replaced in place by the
   thank-you block that sits beside it in the markup. */
(function () {
  var forms = document.querySelectorAll("form.stay-form");
  if (!forms.length) return;
  forms.forEach(function (form) {
    var sending = false;
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (sending) return;
      var err = form.querySelector(".err");
      function fail(msg) {
        if (err) { err.textContent = msg; err.style.display = "block"; }
      }
      if (err) err.style.display = "none";
      function val(name) {
        var el = form.querySelector('[name="' + name + '"]');
        return el ? el.value.trim() : "";
      }
      var firstName = val("firstName");
      if (!firstName) return fail("Tell us your first name.");
      var lastName = val("lastName");
      if (!lastName) return fail("Tell us your last name.");
      var email = val("email");
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail("That email does not look right. Check it and try again.");
      var city = val("city");
      if (!city) return fail("Tell us your city.");
      var country = val("country");
      if (!country) return fail("Tell us your country.");
      var linkedin = val("linkedin");
      if (!linkedin) return fail("Add your LinkedIn profile, so we can find you there.");
      var interests = Array.prototype.map.call(
        form.querySelectorAll('[name="interests"]:checked'),
        function (c) { return c.value; });
      if (!interests.length) return fail("Pick at least one thing you are interested in.");
      var heardAbout = val("heardAbout");
      if (!heardAbout) return fail("Tell us how you heard about THE REAL.");
      var phone = val("phone");
      if (!phone) return fail("Add your phone number.");
      sending = true;
      var btn = form.querySelector('button[type="submit"]');
      if (btn) btn.disabled = true;
      fetch("/api/stay-informed", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          firstName: firstName, lastName: lastName, email: email,
          city: city, country: country, linkedin: linkedin, phone: phone,
          heardAbout: heardAbout, interests: interests, website: val("website"),
        }),
      }).then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (body) {
          if (!r.ok || !body.ok) throw new Error(body.error || "That did not go through. Try again.");
        });
      }).then(function () {
        var thanks = form.parentElement ? form.parentElement.querySelector(".stay-thanks") : null;
        form.style.display = "none";
        if (thanks) thanks.style.display = "block";
      }).catch(function (e2) {
        fail(e2 && e2.message ? e2.message : "That did not go through. Try again.");
        sending = false;
        if (btn) btn.disabled = false;
      });
    });
  });
})();
