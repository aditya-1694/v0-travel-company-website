/* Insight Travels and Tours: site scripts. */
(function () {
  // Footer year
  document.querySelectorAll('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var header = document.querySelector('.site-header');

  // Header turns solid once the page is scrolled
  if (header && document.body.classList.contains('dark-top')) {
    var onScroll = function () { header.classList.toggle('scrolled', window.scrollY > 40); };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  // Reveal on scroll
  if (!reduced && 'IntersectionObserver' in window) {
    var targets = document.querySelectorAll('main h2, .head-row, .svc, .svc-feature, .step, .case, .person, .why > div, .trip, .trip-custom, .trip-mini, .stat, .slider, .about-text, .rounded, .contact-list, .form, .faq details, .itinerary li, .price-card, .ticks li, .final-cta .wrap, .clients-head');
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    targets.forEach(function (el) {
      if (el.closest('.hero, .page-hero, .trip-hero')) return;
      var sibs = Array.prototype.filter.call(el.parentNode.children, function (c) { return c.tagName === el.tagName; });
      el.style.transitionDelay = (Math.min(sibs.indexOf(el), 5) * 80) + 'ms';
      el.classList.add('reveal');
      io.observe(el);
    });
  }

  // Count-up numbers
  var counters = document.querySelectorAll('[data-count]');
  if (counters.length && !reduced && 'IntersectionObserver' in window) {
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        cio.unobserve(e.target);
        var el = e.target, end = +el.dataset.count, suffix = el.dataset.suffix || '', t0 = null;
        var step = function (t) {
          if (!t0) t0 = t;
          var k = Math.min(1, (t - t0) / 1600), v = Math.round(end * (1 - Math.pow(1 - k, 3)));
          el.textContent = v.toLocaleString('en-IN') + (k === 1 ? suffix : '');
          if (k < 1) requestAnimationFrame(step);
        };
        el.textContent = '0';
        requestAnimationFrame(step);
      });
    }, { threshold: 0.5 });
    counters.forEach(function (c) { cio.observe(c); });
  }

  // Testimonial slider
  document.querySelectorAll('[data-slider]').forEach(function (sl) {
    var slides = sl.querySelectorAll('.slide'), dots = sl.querySelector('.slider-dots'), i = 0;
    if (slides.length < 2) return;
    sl.classList.add('ready');
    slides.forEach(function (_, n) {
      var d = document.createElement('button');
      d.type = 'button'; d.setAttribute('role', 'tab'); d.setAttribute('aria-label', 'Testimonial ' + (n + 1));
      d.addEventListener('click', function () { show(n); });
      dots.appendChild(d);
    });
    function show(n) {
      i = (n + slides.length) % slides.length;
      slides.forEach(function (s, k) { s.classList.toggle('active', k === i); });
      dots.querySelectorAll('button').forEach(function (d, k) { d.setAttribute('aria-selected', k === i ? 'true' : 'false'); });
    }
    sl.querySelector('[data-prev]').addEventListener('click', function () { show(i - 1); });
    sl.querySelector('[data-next]').addEventListener('click', function () { show(i + 1); });
    show(0);
  });

  // Mobile menu
  var btn = document.querySelector('.menu-btn');
  var nav = document.getElementById('nav');
  if (btn && nav) {
    btn.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (header) header.classList.toggle('menu-open', open);
    });
    nav.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () { nav.classList.remove('open'); btn.setAttribute('aria-expanded', 'false'); if (header) header.classList.remove('menu-open'); });
    });
  }

  // Enquiry form
  var form = document.getElementById('enquiry-form');
  if (!form) return;
  var status = document.getElementById('form-status');

  // Date pickers: no past dates, and the return date can't be before departure
  var today = new Date(); today.setMinutes(today.getMinutes() - today.getTimezoneOffset());
  var todayStr = today.toISOString().slice(0, 10);
  var from = form.querySelector('[name="date_from"]');
  var to = form.querySelector('[name="date_to"]');
  if (from && to) {
    from.min = todayStr; to.min = todayStr;
    from.addEventListener('change', function () {
      to.min = from.value || todayStr;
      if (to.value && to.value < from.value) to.value = from.value;
    });
  }

  // Prefill from links like index.html?service=leisure&trip=Bali%20Beach%20Paradise#enquire
  var params = new URLSearchParams(window.location.search);
  var service = params.get('service');
  var trip = params.get('trip');
  if (service && form.service) {
    for (var i = 0; i < form.service.options.length; i++) {
      if (form.service.options[i].value === service) form.service.selectedIndex = i;
    }
  }
  if (trip && form.message && !form.message.value) {
    form.message.value = 'I would like to know more about the ' + trip + ' trip.';
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    status.className = 'form-status';
    if (!form.checkValidity()) { form.reportValidity(); return; }
    var data = {};
    new FormData(form).forEach(function (v, k) { data[k] = String(v).trim(); });
    var submit = form.querySelector('button[type="submit"]');
    submit.disabled = true;
    submit.textContent = 'Sending...';
    fetch('/api/send-email', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
      .then(function (r) { if (!r.ok) throw new Error('failed'); return r.json(); })
      .then(function () {
        form.reset();
        status.textContent = 'Thank you. Your enquiry has been sent, and a coordinator will be in touch shortly.';
        status.className = 'form-status ok';
      })
      .catch(function () {
        status.innerHTML = 'Sorry, something went wrong. Please email <a href="mailto:outbound@insighttravels.in">outbound@insighttravels.in</a> or call +91-11-40154725.';
        status.className = 'form-status err';
      })
      .finally(function () { submit.disabled = false; submit.textContent = 'Send enquiry'; });
  });
})();
