// THE REAL Foundation website — shared giving wiring.
// Buttons marked [data-fu] open the Fundraise Up checkout modal for the
// TheREAL campaign (FUNDKRYTJAT). If the widget has not loaded (offline,
// blocked, no JS API), the button falls back to the on-site giving page,
// where the embedded form lives. The Fundraise Up installation snippet
// itself is in each page's <head>, copied byte-for-byte from the proven
// donor page build.
(function () {
  function openFu() {
    try {
      if (window.FundraiseUp && typeof window.FundraiseUp.openCheckout === "function") {
        window.FundraiseUp.openCheckout("FUNDKRYTJAT");
        return true;
      }
    } catch (e) {}
    return false;
  }
  document.querySelectorAll("[data-fu]").forEach(function (el) {
    el.addEventListener("click", function (ev) {
      if (!openFu()) return; // fall through to the href (/contribute)
      ev.preventDefault();
    });
  });
  // Giving is Personal: tap or click pauses the story scroll.
  var trib = document.querySelector(".trib-marquee");
  if (trib) trib.addEventListener("pointerdown", function () { trib.classList.toggle("paused"); });
})();

/* Community stories (Home): a plain story submission from the stories
   section — NOT the giving page's tribute form. Submitting opens the
   visitor's own email to our team (pip-2847@muse.ai, the same review
   queue every story has always used); stories are reviewed by a person
   and never auto-publish. No tribute or donation framing anywhere. */
var hsf = document.getElementById("homeStoryForm");
if (hsf) {
  hsf.addEventListener("submit", function (e) {
    e.preventDefault();
    var name = document.getElementById("homeName").value.trim();
    var email = document.getElementById("homeEmail").value.trim();
    var story = document.getElementById("homeStory").value.trim();
    if (!name || !email || !story) return;
    var subject = encodeURIComponent("My story for the website");
    var body = encodeURIComponent(
      story +
      "\n\nFrom: " + name + "\nMy email: " + email +
      "\n\nPhoto: if I have one to share, it is attached to this email." +
      "\nOkay to share my story after review: yes (change to no if not)."
    );
    window.location.href = "mailto:pip-2847@muse.ai?subject=" + subject + "&body=" + body;
  });
}

/* Live community counter: community numbers only, never money. The server
   caches its Hub probe for 10 minutes; the static fallback text on the page
   already carries the roster numbers, so nothing breaks if this fails. */
var lcs = document.querySelectorAll("[data-live-count]");
if (lcs.length && window.fetch) {
  fetch("/api/community-count").then(function (r) { return r.json(); }).then(function (d) {
    var n = d.hubLiveCount || d.listedInHub;
    if (n) lcs.forEach(function (lc) {
      lc.innerHTML = "Right now, <b>" + Number(n).toLocaleString("en-US") +
        " people</b> are part of THE REAL Hub community, and it keeps growing.";
    });
  }).catch(function () { /* fallback text stays */ });
}

/* Live community counter (Shawn, Nov 29): the community numbers count
   up to their real values when they come into view — community numbers
   only, never money. Targets are fed from /api/community-count where
   the endpoint carries them (walkCities today); the canonical values
   in the markup are the fallback, so the numbers are right even if the
   fetch fails. Reduced motion shows the final values at once. */
(function () {
  var els = document.querySelectorAll("[data-count-up]");
  if (!els.length) return;
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function render(el, v) {
    el.textContent = Math.round(v).toLocaleString("en-US") + (el.getAttribute("data-suffix") || "");
  }
  function animate(el, to) {
    if (reduce || !window.requestAnimationFrame) { render(el, to); return; }
    var t0 = null, dur = 1400;
    function step(t) {
      if (!t0) t0 = t;
      var p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3);
      render(el, to * e);
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  function start(map) {
    var seen = new WeakSet();
    function go(el) {
      if (seen.has(el)) return; seen.add(el);
      var to = Number(el.getAttribute("data-count-up"));
      var key = el.getAttribute("data-count-key");
      if (map && key && map[key]) to = Number(map[key]);
      animate(el, to);
    }
    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) { if (en.isIntersecting) { go(en.target); io.unobserve(en.target); } });
      }, { threshold: 0.3 });
      els.forEach(function (el) { io.observe(el); });
    } else {
      els.forEach(go);
    }
  }
  if (window.fetch) {
    fetch("/api/community-count").then(function (r) { return r.json(); })
      .then(function (d) { start(d); }).catch(function () { start(null); });
  } else start(null);
})();

/* Walks places, fed from the Hub roster: the /walks places list and its
   counts render from the same /api/community-count feed — the server
   computes the city-level aggregates from the Hub roster export
   (people-index.json), so when the roster grows, a new place appears in
   the list with no page edit. The list baked into the page is the same
   roster data and stands as the fallback if the fetch fails. */
(function () {
  var box = document.getElementById("community-places");
  var nums = document.querySelectorAll("[data-feed-num]");
  if ((!box && !nums.length) || !window.fetch) return;
  fetch("/api/community-count").then(function (r) { return r.json(); }).then(function (d) {
    if (!d) return;
    nums.forEach(function (el) {
      var k = el.getAttribute("data-feed-num");
      if (k && d[k]) el.textContent = Number(d[k]).toLocaleString("en-US");
    });
    if (box && Array.isArray(d.cities) && d.cities.length) {
      box.innerHTML = d.cities.map(function (c) {
        var place = String(c.place).replace(/&/g, "&amp;").replace(/</g, "&lt;");
        return "<span>" + place + " <b>" + Number(c.count) + "</b></span>";
      }).join("\n    ");
    }
  }).catch(function () { /* baked roster list stays */ });
})();

/* Live goal progress (Dec 1, 2026): the homepage hero counter. Money
   totals ONLY, as served by this site's own /api/goal-progress, which
   carries the CRM season log sum (Fundraise Up completions land in
   that log) and nothing else. The static card already carries the
   goal; if the feed fails or carries no figure, the card simply never
   shows a raised total. A null figure never renders as $0. The number
   is set as text, never counted up; only the bar width eases. Both
   card instances (desktop side stack, phone inline) update together. */
(function () {
  var cards = document.querySelectorAll(".goal-counter");
  if (!cards.length || !window.fetch) return;
  var fmt = function (n) { return "$" + Math.round(n).toLocaleString("en-US"); };
  /* goalcard1: the stamp is the moment of the latest feed read, in New
     York time, so the card reads as the live counter it is. The feed's
     own asOf (a gift date) no longer drives the stamp. */
  function goalcardStamp() {
    var rp = {};
    new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", month: "long", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit", hour12: true }).formatToParts(new Date()).forEach(function (part) { rp[part.type] = part.value; });
    return "As of " + rp.month + " " + rp.day + ", " + rp.year + ", " + rp.hour + ":" + rp.minute + " " + rp.dayPeriod + " ET. Counting every gift since November 28, 2026.";
  }
  function render(d) {
    if (!d || d.raised === null || d.raised === undefined || !isFinite(Number(d.raised))) return;
    var raised = Number(d.raised);
    var goal = Number(d.goal) || 300000;
    var pct = Math.min(100, raised / goal * 100);
    var asOfTxt = goalcardStamp();
    cards.forEach(function (card) {
      var fig = card.querySelector(".gc-fig-raised");
      if (fig) fig.hidden = false;
      card.querySelector(".gc-raised").textContent = fmt(raised);
      var goalEl = card.querySelector(".gc-goal");
      if (goalEl) goalEl.textContent = fmt(goal);
      card.querySelector(".gc-togo").textContent = fmt(Math.max(0, goal - raised)) + " to go of our " + fmt(goal) + " goal.";
      card.querySelector(".gc-asof").textContent = asOfTxt;
      var fill = card.querySelector(".gc-fill");
      requestAnimationFrame(function () { setTimeout(function () { fill.style.width = Math.max(pct, raised ? 2 : 0) + "%"; }, 300); });
    });
  }
  function poll() {
    fetch("/api/goal-progress").then(function (r) { return r.json(); }).then(render).catch(function () { /* static goal-only card stays */ });
  }
  poll();
  setInterval(poll, 60000);
})();

/* ============================================================
   NEW DONOR TICKER DATA — the scrolling line inside the counter
   card, under the progress line. Newest gift first.
   HOW TO APPEND (fundraiseup-gift-feed-poll): add ONE object at
   the TOP of the TICKER array, same shape:
     { name: "Full Name", city: "City", date: "Dec 1" },
   city: ONLY when a record states the donor's city; otherwise
   "" and the entry renders as name + date only. Never guess.
   date: short display date of the gift ("Dec 1"); for a gift in
   an earlier year include the year ("Oct 29, 2025").
   NO amounts ever. Real, verified Foundation gifts only.
   ============================================================ */
(function () {
  var TICKER = [
    { name: "Alloy Personal Training", city: "Atlanta, GA", date: "Dec 5" },
    { name: "Scilla Andreen", city: "Seattle", date: "Dec 4" },
    { name: "Craig Goos", city: "", date: "Dec 3" },
    { name: "Catharon Miller", city: "Chicago", date: "Dec 3" },
    { name: "Andrew Heintzman", city: "", date: "Dec 3" },
    { name: "Lisanne Canty", city: "Washington, NJ", date: "Dec 3" },
    { name: "Keith Parker", city: "San Francisco", date: "Dec 3" },
    { name: "Mary Jo Willmore", city: "San Francisco", date: "Dec 2" },
    { name: "Amy Bennett", city: "New York", date: "Dec 2" },
    { name: "Lambros Amanatides", city: "", date: "Dec 1" },
    { name: "Howie Gerver", city: "", date: "Dec 1" },
    { name: "Corey Friedman", city: "", date: "Dec 1" },
    { name: "Helen Leffers", city: "", date: "Dec 1" },
    { name: "Andrew Mehalko", city: "", date: "Dec 1" },
    { name: "Klaus Derendorf", city: "Los Angeles", date: "Dec 1" },
    { name: "Jordan Tritt", city: "Atlanta", date: "Dec 1" },
    { name: "Camille Asaro", city: "", date: "Dec 1" },
    { name: "Daniel White", city: "Suwanee", date: "Oct 10" },
    { name: "Antony Besso", city: "Newport Beach", date: "Sep 26" },
    { name: "Tom Tamberrino", city: "", date: "Feb 2" },
    { name: "Danielle Patterson", city: "Charleston", date: "Oct 29, 2025" }
  ];
  var tracks = document.querySelectorAll(".gc-ticker-track");
  if (!tracks.length || !TICKER.length) return;
  tracks.forEach(function (track) {
    for (var c = 0; c < 4; c++) {
      TICKER.forEach(function (t) {
        var el = document.createElement("span");
        el.className = "gc-ticker-item";
        var parts = ["Thank you, " + t.name]; if (t.city) parts.push(t.city); parts.push(t.date);
        el.textContent = parts.join(" \u00b7 ");
        track.appendChild(el);
        var b = document.createElement("b");
        b.className = "gc-ticker-sep"; b.setAttribute("aria-hidden", "true"); b.textContent = "\u2665";
        track.appendChild(b);
      });
    }
  });
})();
