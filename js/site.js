// Renders the portfolio from the JSON files in /content.
// Edit the content through /admin, not here.
(function () {
  "use strict";

  function esc(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  // Only allow web, mail and phone links, so a typo cannot inject script.
  function safeUrl(url) {
    var u = String(url || "").trim();
    if (!u) return "";
    if (/^(https?:|mailto:|tel:)/i.test(u)) return u;
    if (/^\//.test(u)) return u;
    if (/^[\w.-]+\.[a-z]{2,}/i.test(u)) return "https://" + u;
    return "";
  }

  function youtubeId(url) {
    var m = String(url || "").match(/(?:youtu\.be\/|v=|shorts\/|embed\/)([\w-]{11})/);
    return m ? m[1] : "";
  }

  function media(cls, label, src, alt) {
    var img = src
      ? '<img src="' + esc(src) + '" alt="' + esc(alt || "") + '" loading="lazy" onerror="this.remove()">'
      : "";
    return '<figure class="media ' + cls + '">' + esc(label) + img + "</figure>";
  }

  function external(href) {
    return /^https?:/i.test(href) ? ' target="_blank" rel="noopener"' : "";
  }

  function head(title, note) {
    return (
      '<div class="section-head"><h2 class="title">' + esc(title) + "</h2>" +
      (note ? '<p class="note">' + esc(note) + "</p>" : "") +
      "</div>"
    );
  }

  function load(name) {
    return fetch("content/" + name + ".json", { cache: "no-store" }).then(function (r) {
      if (!r.ok) throw new Error(name + " " + r.status);
      return r.json();
    });
  }

  function render(site, film, photos, design) {
    var parts = [];
    var theme = site.theme === "dark" ? "dark" : "light";
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem("ck-theme", theme); } catch (e) {}
    document.title = (site.name || "Portfolio") + " · Video Producer and Content Creator";
    var brand = document.querySelector('[data-bind="name"]');
    if (brand) brand.textContent = site.name || "";

    var channel = safeUrl(site.youtube_channel);

    // Hero
    parts.push(
      '<section id="top" class="wrap hero"><div class="hero-text">' +
        '<div class="eyebrow">' + esc(site.eyebrow) + "</div>" +
        "<h1>" + esc(site.headline) + "</h1>" +
        '<p class="lead">' + esc(site.intro) + "</p>" +
        '<div class="actions"><a class="btn btn-primary" href="#work">See my work</a>' +
        (channel ? '<a class="btn btn-ghost" href="' + esc(channel) + '"' + external(channel) + ">Watch on YouTube</a>" : "") +
        "</div></div>" +
        media("portrait", "Portrait photo", site.portrait, "Portrait of " + (site.name || "")) +
      "</section>"
    );

    // Highlights
    var stats = site.stats || [];
    if (stats.length) {
      parts.push(
        '<section class="stats" aria-label="Highlights"><div class="wrap">' +
          stats.map(function (s) {
            return '<div class="stat"><b>' + esc(s.value) + "</b><span>" + esc(s.label) + "</span></div>";
          }).join("") +
        "</div></section>"
      );
    }

    // Film
    var films = film.items || [];
    parts.push(
      '<section id="work" class="wrap section">' + head(film.title, film.note) +
        '<div class="grid-work">' +
        films.map(function (w) {
          var link = safeUrl(w.link);
          var id = youtubeId(link);
          var img = w.image || (id ? "https://img.youtube.com/vi/" + id + "/hqdefault.jpg" : "");
          var inner =
            media("", "Film still", img, "Still from " + w.title) +
            '<div class="work-row"><h3>' + esc(w.title) + "</h3>" +
            (w.meta ? '<span class="views">' + esc(w.meta) + "</span>" : "") + "</div>" +
            (w.description ? "<p>" + esc(w.description) + "</p>" : "");
          return link
            ? '<a class="work" href="' + esc(link) + '"' + external(link) + ">" + inner + "</a>"
            : '<div class="work">' + inner + "</div>";
        }).join("") +
        "</div>" +
        (channel ? '<a class="btn btn-ghost more" href="' + esc(channel) + '"' + external(channel) + ">Watch more on YouTube</a>" : "") +
      "</section>"
    );

    // Photography
    var shots = photos.items || [];
    if (shots.length) {
      parts.push(
        '<section id="photography" class="photo-band"><div class="wrap section">' + head(photos.title, photos.note) +
          '<div class="gallery">' +
          shots.map(function (p, i) {
            return (
              '<figure class="media shot' + (i === 0 ? " shot-big" : "") + '">Photo' +
              (p.image ? '<img src="' + esc(p.image) + '" alt="' + esc(p.alt || p.caption || "") + '" loading="lazy" onerror="this.remove()">' : "") +
              (p.caption ? "<figcaption>" + esc(p.caption) + "</figcaption>" : "") +
              "</figure>"
            );
          }).join("") +
        "</div></div></section>"
      );
    }

    // Design
    var designs = design.items || [];
    if (designs.length) {
      parts.push(
        '<section id="design" class="wrap section">' + head(design.title, design.note) +
          '<div class="grid-design">' +
          designs.map(function (d) {
            var link = safeUrl(d.link);
            var inner =
              media("design-cover", "Design", d.image, "Cover of " + d.title) +
              "<h3>" + esc(d.title) + "</h3>" +
              (d.description ? "<p>" + esc(d.description) + "</p>" : "");
            return link
              ? '<a class="work" href="' + esc(link) + '"' + external(link) + ">" + inner + "</a>"
              : '<div class="work">' + inner + "</div>";
          }).join("") +
        "</div></section>"
      );
    }

    // About
    parts.push(
      '<section id="about" class="wrap section about"><div><h2 class="title">About me</h2></div>' +
        '<div class="about-body">' +
        (site.about || []).map(function (p) { return "<p>" + esc(p.text) + "</p>"; }).join("") +
        "</div></section>"
    );

    // Skills
    parts.push(
      '<section id="skills" class="skills"><div class="wrap section">' +
        '<div class="section-head"><h2 class="title">What I do</h2></div>' +
        '<div class="grid-skills">' +
        (site.skills || []).map(function (s) {
          return '<div class="skill"><h3>' + esc(s.title) + "</h3><p>" + esc(s.text) + "</p></div>";
        }).join("") +
        "</div></div></section>"
    );

    // Experience and education
    parts.push(
      '<section class="wrap section cv" aria-label="Experience and education">' +
        "<div><h2>Experience</h2>" +
        (site.experience || []).map(function (e) {
          return (
            '<div class="item">' +
            (e.period ? '<div class="when">' + esc(e.period) + "</div>" : "") +
            '<div class="what">' + esc(e.title) + "</div>" +
            (e.place ? '<div class="where">' + esc(e.place) + "</div>" : "") +
            "</div>"
          );
        }).join("") +
        "</div><div><h2>Education and certificates</h2>" +
        (site.education || []).map(function (e) {
          return (
            '<div class="item"><div class="what">' + esc(e.title) + "</div>" +
            (e.detail ? '<div class="where">' + esc(e.detail) + "</div>" : "") +
            "</div>"
          );
        }).join("") +
        "</div></section>"
    );

    // Contact
    var links = [];
    if (site.email) links.push(['mailto:' + site.email.trim(), site.email.trim()]);
    var li = safeUrl(site.linkedin);
    if (li) links.push([li, "LinkedIn"]);
    var wa = String(site.whatsapp || "").replace(/\D/g, "");
    if (wa) links.push(["https://wa.me/" + wa, "WhatsApp"]);
    var ig = safeUrl(site.instagram);
    if (ig) links.push([ig, "Instagram"]);

    parts.push(
      '<section id="contact" class="wrap" style="padding-bottom:88px"><div class="contact-box">' +
        "<div><h2>" + esc(site.contact_title) + "</h2><p>" + esc(site.contact_text) + "</p></div>" +
        '<ul class="contact-links">' +
        links.map(function (l) {
          return '<li><a href="' + esc(l[0]) + '"' + external(l[0]) + ">" + esc(l[1]) + "</a></li>";
        }).join("") +
        "</ul></div></section>"
    );

    document.getElementById("main").innerHTML = parts.join("\n");
    document.getElementById("footer").textContent = site.footer || "";

    // Jump to the section in the address bar, now that it exists.
    if (location.hash) {
      var target = document.getElementById(location.hash.slice(1));
      if (target) target.scrollIntoView();
    }
  }

  Promise.all([load("site"), load("film"), load("photos"), load("design")])
    .then(function (d) { render(d[0], d[1], d[2], d[3]); })
    .catch(function (err) {
      document.getElementById("main").innerHTML =
        '<p class="loading">The content could not be loaded. If you opened this file directly from your computer, open it through the website address instead.</p>';
      if (window.console) console.error(err);
    });
})();
