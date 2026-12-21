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
      '<div class="section-head" data-reveal><h2 class="title">' + esc(title) + "</h2>" +
      (note ? '<p class="note">' + esc(note) + "</p>" : "") +
      "</div>"
    );
  }


  // Line icons for the experience and education lists.
  var ICONS = {
    work: '<path d="M4 8h16v11H4z"/><path d="M9 8V6a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/><path d="M4 13h16"/>',
    degree: '<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c2 1.5 4 2 6 2s4-.5 6-2v-5"/><path d="M22 9v6"/>',
    camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
    colour: '<circle cx="9" cy="9" r="5"/><circle cx="15" cy="9" r="5"/><circle cx="12" cy="14" r="5"/>',
    award: '<circle cx="12" cy="9" r="5"/><path d="M8.5 13l-1.5 8 5-3 5 3-1.5-8"/>',
    video: '<rect x="3" y="6" width="13" height="12" rx="2"/><path d="M16 10.5l5-3v9l-5-3z"/><circle cx="7" cy="10" r="1" fill="currentColor"/>',
    edit: '<path d="M4 7h10"/><path d="M18 7h2"/><circle cx="16" cy="7" r="2"/><path d="M4 12h3"/><path d="M11 12h9"/><circle cx="9" cy="12" r="2"/><path d="M4 17h12"/><path d="M20 17h0"/><circle cx="18" cy="17" r="2"/>',
    design: '<path d="M12 3l7 7-5 9H10l-5-9z"/><circle cx="12" cy="11" r="1.6"/><path d="M12 3v6.4"/><path d="M9 21h6"/>',
    megaphone: '<path d="M3 10v4a1 1 0 0 0 1 1h3l8 4V5L7 9H4a1 1 0 0 0-1 1z"/><path d="M19 9a4 4 0 0 1 0 6"/><path d="M7 15l1.5 5h3L10 16"/>',
    people: '<circle cx="9" cy="8" r="3"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><circle cx="17" cy="9" r="2.4"/><path d="M16 14.2c2.9.3 5 2.6 5 5.8"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0"/><path d="M12 18v3"/>',
    play: '<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M10 8.5v4l3.5-2z" fill="currentColor"/><path d="M7 20h10"/>',
    eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18"/><path d="M8 3v4"/><path d="M16 3v4"/><path d="M8 15h3"/>',
    idea: '<path d="M9 18h6"/><path d="M10 21h4"/><path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>'
  };

  function svgIcon(name, cls, size) {
    return (
      '<span class="' + cls + '" aria-hidden="true"><svg viewBox="0 0 24 24" width="' + size + '" height="' + size + '" fill="none" ' +
      'stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' + ICONS[name] + "</svg></span>"
    );
  }

  function statIcon(s) {
    var name = String(s.icon || "").trim().toLowerCase();
    if (!ICONS[name]) {
      var t = ((s.label || "") + " " + (s.value || "")).toLowerCase();
      if (/view|watch|tonton/.test(t)) name = "eye";
      else if (/subscri|follower|audience|people/.test(t)) name = "people";
      else if (/podcast|episode|audio/.test(t)) name = "mic";
      else if (/year|yrs|tahun/.test(t)) name = "calendar";
      else if (/film|video/.test(t)) name = "video";
      else name = "award";
    }
    return svgIcon(name, "stat-icon", 22);
  }

  function skillIcon(s) {
    var name = String(s.icon || "").trim().toLowerCase();
    if (!ICONS[name]) {
      var t = ((s.title || "") + " " + (s.text || "")).toLowerCase();
      var title = (s.title || "").toLowerCase();
      if (/photo|foto|design|desain/.test(title)) name = "design";
      else if (/edit|colou?r|grading/.test(title)) name = "edit";
      else if (/market|church|gereja|partner|brand/.test(title)) name = "megaphone";
      else if (/podcast|audio|voice/.test(title)) name = "mic";
      else if (/video|film|production|produksi/.test(t)) name = "video";
      else name = "idea";
    }
    return (
      '<span class="skill-icon" aria-hidden="true"><svg viewBox="0 0 24 24" width="28" height="28" fill="none" ' +
      'stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' + ICONS[name] + "</svg></span>"
    );
  }

  function itemIcon(item, kind) {
    var logo = String(item.logo || "").trim();
    if (logo) {
      return '<span class="item-icon has-logo"><img src="' + esc(logo) + '" alt="" loading="lazy" onerror="this.remove()"></span>';
    }
    var name = "award";
    var text = (item.title || "").toLowerCase();
    if (kind === "work") name = "work";
    else if (/bachelor|degree|sarjana|master|diploma|university|universitas/.test(text)) name = "degree";
    else if (/photo|foto/.test(text)) name = "camera";
    else if (/colou?r|davinci|grading/.test(text)) name = "colour";
    return (
      '<span class="item-icon" aria-hidden="true"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" ' +
      'stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' + ICONS[name] + "</svg></span>"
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

    // Hero: a full-width video banner when a reel is set, otherwise text + portrait.
    var video = String(site.hero_video || "").trim();
    var ytId = video ? "" : youtubeId(site.hero_youtube);
    var heroText =
      '<div class="hero-text" data-reveal>' +
        '<div class="eyebrow">' + esc(site.eyebrow) + "</div>" +
        "<h1>" + esc(site.headline) + "</h1>" +
        '<p class="lead">' + esc(site.intro) + "</p>" +
        '<div class="actions"><a class="btn btn-primary" href="#work">See my work</a>' +
        (channel ? '<a class="btn btn-ghost" href="' + esc(channel) + '"' + external(channel) + ">Watch on YouTube</a>" : "") +
        "</div></div>";
    if (ytId) {
      var poster = site.hero_poster || "https://img.youtube.com/vi/" + ytId + "/maxresdefault.jpg";
      var params = "autoplay=1&mute=1&loop=1&playlist=" + ytId +
        "&controls=0&playsinline=1&rel=0&disablekb=1&iv_load_policy=3&modestbranding=1";
      parts.push(
        '<section id="top" class="hero-video" style="background-image:url(' + "'" + esc(poster) + "'" + ')">' +
          '<iframe class="hero-yt" src="https://www.youtube-nocookie.com/embed/' + ytId + "?" + params + '"' +
          ' title="Showreel" tabindex="-1" aria-hidden="true" allow="autoplay; encrypted-media" frameborder="0"></iframe>' +
          '<div class="hero-shade"></div>' +
          '<div class="wrap hero-inner">' + heroText + "</div>" +
          '<a class="scroll-cue" href="#work" aria-label="Scroll to my work"><span></span></a>' +
        "</section>"
      );
    } else if (video) {
      parts.push(
        '<section id="top" class="hero-video">' +
          '<video class="hero-bg" autoplay muted loop playsinline preload="metadata"' +
          (site.hero_poster ? ' poster="' + esc(site.hero_poster) + '"' : "") +
          ' aria-hidden="true"><source src="' + esc(video) + '" type="video/mp4"></video>' +
          '<div class="hero-shade"></div>' +
          '<div class="wrap hero-inner">' + heroText + "</div>" +
          '<a class="scroll-cue" href="#work" aria-label="Scroll to my work"><span></span></a>' +
        "</section>"
      );
    } else {
      parts.push(
        '<section id="top" class="wrap hero">' + heroText +
          media("portrait", "Portrait photo", site.portrait, "Portrait of " + (site.name || "")) +
        "</section>"
      );
    }

    // Highlights
    var stats = site.stats || [];
    if (stats.length) {
      parts.push(
        '<section class="stats" aria-labelledby="impact-title"><div class="wrap">' +
          '<h2 id="impact-title" class="stats-title" data-reveal>' + esc(site.stats_title || "Key Impact") + "</h2>" +
          '<div class="stats-grid">' +
          stats.map(function (s) {
            return '<div class="stat" data-reveal>' + statIcon(s) + '<b data-count="' + esc(s.value) + '">' + esc(s.value) + "</b><span>" + esc(s.label) + "</span></div>";
          }).join("") +
        "</div></div></section>"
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
          var feat = w.featured ? " work-featured" : "";
          var custom = String(w.image || "").trim();
          var img = custom || (id ? "https://img.youtube.com/vi/" + id + "/maxresdefault.jpg" : "");
          var fallback = !custom && id ? "https://img.youtube.com/vi/" + id + "/hqdefault.jpg" : "";
          var zoom = { small: " zoom-1", medium: " zoom-2", large: " zoom-3" }[w.zoom] || "";
          var fig =
            '<figure class="media' + zoom + '">Film still' +
            (img
              ? '<img src="' + esc(img) + '" alt="' + esc("Still from " + w.title) + '" loading="lazy" ' +
                (fallback
                  ? 'data-fallback="' + esc(fallback) + '" onerror="if(this.dataset.fallback){this.src=this.dataset.fallback;this.removeAttribute(\'data-fallback\')}else{this.remove()}"'
                  : 'onerror="this.remove()"') + ">"
              : "") +
            "</figure>";
          var inner =
            fig +
            '<div class="work-row"><h3>' + (w.featured ? '<span class="fav-badge">Favourite</span>' : "") + esc(w.title) + "</h3>" +
            (w.meta ? '<span class="views">' + esc(w.meta) + "</span>" : "") + "</div>" +
            (w.description ? "<p>" + esc(w.description) + "</p>" : "");
          return link
            ? '<a class="work' + feat + '" data-reveal href="' + esc(link) + '"' + external(link) + ">" + inner + "</a>"
            : '<div class="work' + feat + '" data-reveal>' + inner + "</div>";
        }).join("") +
        "</div>" +
        (channel ? '<a class="btn btn-ghost more" href="' + esc(channel) + '"' + external(channel) + ">Watch more on YouTube</a>" : "") +
      "</section>"
    );

    // Photography
    var photoPart = "";
    var series = photos.series || (photos.items ? [{ title: "", text: "", items: photos.items }] : []);
    series = series.filter(function (g) { return g.items && g.items.some(function (p) { return p.image; }); });
    if (series.length) {
      var SHOW = 6;
      var out = [], albums = [];
      function flushAlbums() {
        if (albums.length) out.push('<div class="album-grid">' + albums.join("") + "</div>");
        albums = [];
      }
      series.forEach(function (g, gi) {
        var shots = g.items.filter(function (p) { return p.image; });
        if (g.layout === "album") {
          albums.push(albumCard("photo-" + gi, g.title, g.text, shots, g.cover, shots.length + (shots.length === 1 ? " photo" : " photos"), "", "See all photos"));
          return;
        }
        flushAlbums();
        var show = shots.length <= SHOW + 2 ? shots.length : SHOW;
        var extra = shots.length - show;
        out.push(
          '<div class="photo-series">' +
          (g.title ? '<div class="series-head" data-reveal><h3>' + esc(g.title) + "</h3>" + (g.text ? "<p>" + esc(g.text) + "</p>" : "") + "</div>" : "") +
          '<div class="gallery" data-lb id="gallery-' + gi + '">' +
          shots.map(function (p, i) { return shotHtml(p, i >= show ? " is-more" : "", i < show); }).join("") +
          "</div>" +
          (extra > 0 ? '<button type="button" class="btn btn-ghost show-more" aria-controls="gallery-' + gi + '" aria-expanded="false" data-more="' + extra + '">Show ' + extra + " more photos</button>" : "") +
          "</div>"
        );
      });
      flushAlbums();
      photoPart = ('<section id="photography" class="photo-band"><div class="wrap section">' + head(photos.title, photos.note) + out.join("") + "</div></section>");
    }

    // Design
    var designs = design.items || [];
    if (designs.length) {
      var cards = designs.filter(function (d) { return !(d.gallery && d.gallery.length); });
      var projects = designs.filter(function (d) { return d.gallery && d.gallery.length && d.layout !== "album"; });
      var designAlbums = designs.filter(function (d) { return d.gallery && d.gallery.length && d.layout === "album"; });
      parts.push(
        '<section id="design" class="wrap section">' + head(design.title, design.note) +
          projects.map(function (d) {
            var link = safeUrl(d.link);
            var shots = d.gallery.filter(function (g) { return g.image; });
            return (
              '<div class="design-project">' +
              '<div class="project-head" data-reveal><div><h3>' + esc(d.title) + "</h3>" +
              (d.meta ? '<span class="views">' + esc(d.meta) + "</span>" : "") + "</div>" +
              "<div>" + (d.description ? "<p>" + esc(d.description) + "</p>" : "") +
              (link ? '<a class="btn btn-ghost" href="' + esc(link) + '"' + external(link) + ">See it on Instagram</a>" : "") +
              "</div></div>" +
              '<div class="cover-grid" data-lb>' +
              shots.map(function (g) {
                return (
                  '<figure class="cover" data-reveal><img src="' + esc(g.image) + '" alt="' + esc(g.alt || g.caption || "") +
                  '" loading="lazy" onerror="this.parentNode.remove()">' +
                  (g.caption ? "<figcaption>" + esc(g.caption) + "</figcaption>" : "") + "</figure>"
                );
              }).join("") +
              "</div></div>"
            );
          }).join("") +
          (designAlbums.length
            ? '<div class="album-grid">' +
              designAlbums.map(function (d, di) {
                var shots = d.gallery.filter(function (g) { return g.image; });
                return albumCard("design-" + di, d.title, d.description, shots, d.image, d.meta || shots.length + " images", safeUrl(d.link), "See the project");
              }).join("") +
              "</div>"
            : "") +
          (cards.length
            ? '<div class="grid-design">' +
              cards.map(function (d) {
                var link = safeUrl(d.link);
                var inner =
                  media("design-cover", "Design", d.image, "Cover of " + d.title) +
                  "<h3>" + esc(d.title) + "</h3>" +
                  (d.description ? "<p>" + esc(d.description) + "</p>" : "");
                return link
                  ? '<a class="work" data-reveal href="' + esc(link) + '"' + external(link) + ">" + inner + "</a>"
                  : '<div class="work" data-reveal>' + inner + "</div>";
              }).join("") +
              "</div>"
            : "") +
        "</section>"
      );
    }

    // Photography goes after Design
    if (photoPart) parts.push(photoPart);

    // About (shows the portrait here when the hero is a video banner)
    parts.push(
      '<section id="about" class="wrap section about"><div class="about-side" data-reveal><h2 class="title">About me</h2>' +
        ((video || ytId) && site.portrait ? media("portrait portrait-about", "Portrait photo", site.portrait, "Portrait of " + (site.name || "")) : "") +
        "</div>" +
        '<div class="about-body" data-reveal>' +
        (site.about || []).map(function (p) { return "<p>" + esc(p.text) + "</p>"; }).join("") +
        "</div></section>"
    );

    // Skills
    parts.push(
      '<section id="skills" class="skills"><div class="wrap section">' +
        '<div class="section-head" data-reveal><h2 class="title">What I do</h2></div>' +
        '<div class="grid-skills">' +
        (site.skills || []).map(function (s) {
          return '<div class="skill" data-reveal>' + skillIcon(s) + '<h3>' + esc(s.title) + "</h3><p>" + esc(s.text) + "</p></div>";
        }).join("") +
        "</div></div></section>"
    );

    // Experience and education, each item with a logo or a fitting icon
    parts.push(
      '<section class="wrap section cv" aria-label="Experience and education">' +
        "<div data-reveal><h2>Experience</h2>" +
        (site.experience || []).map(function (e) {
          return (
            '<div class="item has-icon">' + itemIcon(e, "work") + '<div class="item-text">' +
            (e.period ? '<div class="when">' + esc(e.period) + "</div>" : "") +
            '<div class="what">' + esc(e.title) + "</div>" +
            (e.place ? '<div class="where">' + esc(e.place) + "</div>" : "") +
            "</div></div>"
          );
        }).join("") +
        "</div><div data-reveal><h2>Education and certificates</h2>" +
        (site.education || []).map(function (e) {
          return (
            '<div class="item has-icon">' + itemIcon(e, "edu") + '<div class="item-text">' +
            '<div class="what">' + esc(e.title) + "</div>" +
            (e.detail ? '<div class="where">' + esc(e.detail) + "</div>" : "") +
            "</div></div>"
          );
        }).join("") +
        "</div></section>"
    );

    // Contact
    var SOCIAL = {
      email: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M3.5 6.5l8.5 6.5 8.5-6.5"/>',
      linkedin: '<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M8 10.5V16"/><circle cx="8" cy="7.6" r=".9" fill="currentColor" stroke="none"/><path d="M12 16v-5.5"/><path d="M12 13c0-1.7 1-2.7 2.4-2.7S16.5 11.2 16.5 13v3"/>',
      whatsapp: '<path d="M4 20l1.3-3.9A8 8 0 1 1 8 18.8z"/><path d="M9.2 8.8c.2 2.7 2.6 5.3 5.6 5.8l1-1.3-1.8-1-.9.8c-.9-.4-1.8-1.3-2.2-2.2l.8-.9-1-1.8z"/>',
      instagram: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.3" cy="6.7" r="1" fill="currentColor" stroke="none"/>'
    };
    var links = [];
    var ig = safeUrl(site.instagram);
    if (ig) {
      var handle = (ig.match(/instagram\.com\/([A-Za-z0-9._]+)/i) || [])[1];
      links.push([ig, "instagram", handle ? "Instagram @" + handle : "Instagram"]);
    }
    if (site.email) links.push(["mailto:" + site.email.trim(), "email", "Email " + site.email.trim()]);
    var li = safeUrl(site.linkedin);
    if (li) links.push([li, "linkedin", "LinkedIn"]);
    var wa = String(site.whatsapp || "").replace(/\D/g, "");
    if (wa) links.push(["https://wa.me/" + wa, "whatsapp", "WhatsApp"]);

    parts.push(
      '<section id="contact" class="wrap" style="padding-bottom:88px"><div class="contact-box" data-reveal>' +
        "<div><h2>" + esc(site.contact_title) + "</h2><p>" + esc(site.contact_text) + "</p></div>" +
        '<ul class="contact-links">' +
        links.map(function (l) {
          return (
            '<li><a class="social" href="' + esc(l[0]) + '"' + external(l[0]) + ' aria-label="' + esc(l[2]) + '" title="' + esc(l[2]) + '">' +
            '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
            SOCIAL[l[1]] + "</svg></a></li>"
          );
        }).join("") +
        "</ul></div></section>"
    );

    document.getElementById("main").innerHTML = parts.join("\n");
    document.getElementById("footer").textContent = site.footer || "";
    setupMotion();
    setupAlbums();
    setupLightbox();

    // Jump to the section in the address bar, now that it exists.
    if (location.hash) {
      var target = document.getElementById(location.hash.slice(1));
      if (target) target.scrollIntoView();
    }
  }


  // ---------- Motion: scroll reveals, count-up numbers, hero parallax ----------
  function shotHtml(p, cls, reveal) {
    return (
      '<figure class="shot' + (cls || "") + '"' + (reveal ? " data-reveal" : "") + ">" +
      '<img src="' + esc(p.image) + '" alt="' + esc(p.alt || p.caption || "") + '" loading="lazy" onerror="this.parentNode.remove()">' +
      (p.caption ? "<figcaption>" + esc(p.caption) + "</figcaption>" : "") +
      "</figure>"
    );
  }

  function albumCard(id, title, text, shots, cover, count, link, cta) {
    var first = String(cover || "").trim() || (shots[0] && shots[0].image) || "";
    var alt = (shots[0] && (shots[0].alt || shots[0].caption)) || title;
    return (
      '<button type="button" class="album-card" data-reveal data-album="album-' + id + '" aria-haspopup="dialog">' +
      '<span class="album-cover"><img src="' + esc(first) + '" alt="' + esc(alt) + '" loading="lazy"></span>' +
      '<span class="album-info"><span class="album-title">' + esc(title) + '</span><span class="album-count">' + esc(count) + "</span></span>" +
      '<span class="album-cta">' + esc(cta) + ' <span aria-hidden="true">\u2192</span></span>' +
      "</button>" +
      '<div class="album-modal" id="album-' + id + '" role="dialog" aria-modal="true" aria-label="' + esc(title) + '">' +
      '<div class="album-panel"><button type="button" class="album-close" aria-label="Close">\u00d7</button>' +
      '<div class="series-head"><h3>' + esc(title) + "</h3>" + (text ? "<p>" + esc(text) + "</p>" : "") + "</div>" +
      (link ? '<a class="btn btn-ghost album-link" href="' + esc(link) + '"' + external(link) + ">Open link</a>" : "") +
      '<div class="gallery" data-lb>' + shots.map(function (p) { return shotHtml(p, "", false); }).join("") + "</div>" +
      "</div></div>"
    );
  }

  function setupAlbums() {
    var last = null;
    function closeAll() {
      Array.prototype.forEach.call(document.querySelectorAll(".album-modal.open"), function (m) { m.classList.remove("open"); });
      document.body.style.overflow = "";
      if (last && last.focus) last.focus();
    }
    Array.prototype.forEach.call(document.querySelectorAll(".album-card"), function (card) {
      card.addEventListener("click", function () {
        var m = document.getElementById(card.getAttribute("data-album"));
        if (!m) return;
        last = card;
        m.classList.add("open");
        m.scrollTop = 0;
        document.body.style.overflow = "hidden";
        m.querySelector(".album-close").focus();
      });
    });
    Array.prototype.forEach.call(document.querySelectorAll(".album-modal"), function (m) {
      m.addEventListener("click", function (e) {
        if (e.target === m || e.target.classList.contains("album-close")) closeAll();
      });
    });
    document.addEventListener("keydown", function (e) {
      if (e.key !== "Escape" || document.querySelector(".lightbox.open")) return;
      if (document.querySelector(".album-modal.open")) closeAll();
    });
  }

  function setupLightbox() {
    Array.prototype.forEach.call(document.querySelectorAll(".show-more"), function (btn) {
      btn.addEventListener("click", function () {
        var g = document.getElementById(btn.getAttribute("aria-controls"));
        var open = g.classList.toggle("expanded");
        btn.setAttribute("aria-expanded", open ? "true" : "false");
        btn.textContent = open ? "Show fewer photos" : "Show " + btn.getAttribute("data-more") + " more photos";
        if (!open) g.parentNode.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    });
    var imgs = Array.prototype.slice.call(document.querySelectorAll("[data-lb] img"));
    if (!imgs.length) return;
    var box = document.createElement("div");
    box.className = "lightbox";
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-modal", "true");
    box.setAttribute("aria-label", "Photo viewer");
    box.innerHTML =
      '<button class="lb-close" aria-label="Close">\u00d7</button>' +
      '<button class="lb-prev" aria-label="Previous photo">\u2039</button>' +
      '<img alt=""><p></p>' +
      '<button class="lb-next" aria-label="Next photo">\u203a</button>';
    document.body.appendChild(box);
    var big = box.querySelector("img"), cap = box.querySelector("p"), idx = 0, last = null;
    var multi = imgs.length > 1;
    box.querySelector(".lb-prev").hidden = !multi;
    box.querySelector(".lb-next").hidden = !multi;
    function visible(g) { return imgs.filter(function (im) { return im.offsetParent !== null && im.closest("[data-lb]") === g; }); }
    var list = imgs;
    function show(i) {
      idx = (i + list.length) % list.length;
      var src = list[idx];
      big.src = src.currentSrc || src.src;
      big.alt = src.alt;
      var fc = src.parentNode.querySelector("figcaption");
      cap.textContent = fc ? fc.textContent : "";
    }
    function open(i) { last = document.activeElement; list = visible(imgs[i].closest("[data-lb]")); i = list.indexOf(imgs[i]); multi = list.length > 1; box.querySelector(".lb-prev").hidden = !multi; box.querySelector(".lb-next").hidden = !multi; show(i); box.classList.add("open"); document.body.style.overflow = "hidden"; box.querySelector(".lb-close").focus(); }
    function close() { box.classList.remove("open"); document.body.style.overflow = document.querySelector(".album-modal.open") ? "hidden" : ""; if (last && last.focus) last.focus(); }
    imgs.forEach(function (im, i) {
      im.setAttribute("tabindex", "0");
      im.setAttribute("role", "button");
      im.addEventListener("click", function () { open(i); });
      im.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(i); } });
    });
    box.addEventListener("click", function (e) {
      var t = e.target;
      if (t.classList.contains("lb-prev")) show(idx - 1);
      else if (t.classList.contains("lb-next")) show(idx + 1);
      else if (t !== big) close();
    });
    document.addEventListener("keydown", function (e) {
      if (!box.classList.contains("open")) return;
      if (e.key === "Escape") close();
      else if (e.key === "ArrowLeft" && multi) show(idx - 1);
      else if (e.key === "ArrowRight" && multi) show(idx + 1);
    });
  }

  function setupMotion() {
    var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var root = document.documentElement;
    var header = document.querySelector("header.site");
    var heroVideo = document.querySelector(".hero-bg");
    var heroInner = document.querySelector(".hero-inner");

    // Header gets a shadow once the page scrolls; it turns solid over the video banner.
    function onScroll() {
      var y = window.scrollY || window.pageYOffset;
      if (header) header.classList.toggle("scrolled", y > 8);
      if (!reduce && heroInner && y < window.innerHeight) {
        heroInner.style.transform = "translateY(" + y * 0.25 + "px)";
        heroInner.style.opacity = String(Math.max(0, 1 - y / (window.innerHeight * 0.7)));
        if (heroVideo) heroVideo.style.transform = "scale(" + (1 + y / 4000) + ")";
      }
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    if (reduce) {
      if (heroVideo) { heroVideo.removeAttribute("autoplay"); heroVideo.pause(); }
      return;
    }

    root.classList.add("motion");

    // Stagger items that sit in the same grid.
    document.querySelectorAll("[data-reveal]").forEach(function (el) {
      var parent = el.parentElement;
      if (!parent) return;
      var siblings = Array.prototype.filter.call(parent.children, function (c) { return c.hasAttribute("data-reveal"); });
      var i = siblings.indexOf(el);
      if (siblings.length > 1 && i > 0) el.style.transitionDelay = Math.min(i, 6) * 80 + "ms";
    });

    if (!("IntersectionObserver" in window)) {
      document.querySelectorAll("[data-reveal]").forEach(function (el) { el.classList.add("in"); });
      return;
    }

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add("in");
        var num = e.target.querySelector("[data-count]");
        if (num) countUp(num);
        io.unobserve(e.target);
      });
    }, { threshold: 0.15, rootMargin: "0px 0px -40px 0px" });
    document.querySelectorAll("[data-reveal]").forEach(function (el) { io.observe(el); });

    // Pause the banner video while it is off screen, to save battery and data.
    if (heroVideo) {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) { var p = heroVideo.play(); if (p && p.catch) p.catch(function () {}); }
          else heroVideo.pause();
        });
      }).observe(heroVideo);
    }
  }

  // Counts "28.5M", "415K", "37" or "11 yrs" up from zero, keeping the suffix.
  function countUp(el) {
    var raw = el.getAttribute("data-count") || "";
    var m = raw.match(/^([^0-9]*)([0-9]+(?:[.,][0-9]+)?)(.*)$/);
    if (!m) return;
    var target = parseFloat(m[2].replace(",", "."));
    var decimals = (m[2].split(/[.,]/)[1] || "").length;
    var start = null, dur = 1400;
    function step(ts) {
      if (start === null) start = ts;
      var p = Math.min(1, (ts - start) / dur);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = m[1] + (target * eased).toFixed(decimals) + m[3];
      if (p < 1) requestAnimationFrame(step); else el.textContent = raw;
    }
    requestAnimationFrame(step);
  }

  Promise.all([load("site"), load("film"), load("photos"), load("design")])
    .then(function (d) { render(d[0], d[1], d[2], d[3]); })
    .catch(function (err) {
      document.getElementById("main").innerHTML =
        '<p class="loading">The content could not be loaded. If you opened this file directly from your computer, open it through the website address instead.</p>';
      if (window.console) console.error(err);
    });
})();
