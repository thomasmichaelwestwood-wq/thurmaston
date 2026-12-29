document.addEventListener("DOMContentLoaded", function () {
  var contentEl = document.getElementById("place-content");
  var notFoundEl = document.getElementById("place-not-found");
  var headingEl = document.getElementById("place-heading");
  var crumbEl = document.getElementById("place-crumb");
  var heroEl = document.getElementById("place-hero");
  var heroMediaEl = document.getElementById("place-hero-media");
  var heroImgEl = document.getElementById("place-hero-img");
  var factsEl = document.getElementById("place-photo-facts");
  var namesPanelEl = document.getElementById("place-names-panel");
  var namesListEl = document.getElementById("place-names-list");
  var namesSaveBtn = document.getElementById("place-names-save-btn");
  var namesStatusEl = document.getElementById("place-names-status");
  var historyEl = document.getElementById("place-history");
  var actionsEl = document.getElementById("place-actions");
  var knowMoreBtn = document.getElementById("place-know-more-btn");
  var knowMoreModal = document.getElementById("place-know-more-modal");
  var downloadPdfBtn = document.getElementById("place-download-pdf-btn");
  var downloadPhotoBtn = document.getElementById("place-download-photo-btn");
  var relatedEl = document.getElementById("place-related");
  var backLinkEl = document.getElementById("place-back-link");
  var locationBannerEl = document.getElementById("place-location-banner");
  var chronologyBannerEl = document.getElementById("place-chronology-banner");
  var zoomOverlay = document.getElementById("place-zoom-overlay");
  var zoomStage = document.getElementById("place-zoom-stage");
  var zoomImage = document.getElementById("place-zoom-image");
  var zoomCloseBtn = document.getElementById("place-zoom-close");
  var zoomInBtn = document.getElementById("place-zoom-in");
  var zoomOutBtn = document.getElementById("place-zoom-out");
  var zoomResetBtn = document.getElementById("place-zoom-reset");
  if (!contentEl) return;

  var params = new URLSearchParams(location.search);
  var photoParam = params.get("photo");
  var slugParam = params.get("slug");
  if (!photoParam && !slugParam) {
    showNotFound();
    return;
  }

  // Waits on MAP_CATEGORIES_READY too (js/map-categories.js), so the
  // category label/colour lookups below never run against a
  // MAP_CATEGORIES that's still only the "other"/"photo" fallback.
  var categoriesReadyPromise = (typeof MAP_CATEGORIES_READY !== "undefined") ? MAP_CATEGORIES_READY : Promise.resolve();

  Promise.all([
    fetch("data/photos.json").then(function (res) { return res.ok ? res.json() : []; }).catch(function () { return []; }),
    categoriesReadyPromise
  ]).then(function (results) {
    var photos = results[0];
    var photoById = {};
    photos.forEach(function (p) { photoById[p.id] = p; });

    var primaryPhoto = photoParam ? photoById[photoParam] : null;
    // A story page can be reached two ways: a photo whose own pageSlug
    // points at one (the normal case now), or an explicit ?slug= for a
    // page opened without a specific photo in mind. Either can supply
    // the slug; the photo, when present, is what drives everything else.
    var slug = slugParam || (primaryPhoto && primaryPhoto.pageSlug) || null;

    if (!primaryPhoto && !slug) {
      showNotFound();
      return;
    }

    if (slug) {
      fetch("data/pages/" + encodeURIComponent(slug) + ".json").then(function (res) { return res.ok ? res.json() : null; }).catch(function () { return null; }).then(function (page) {
        renderPage(page, primaryPhoto, photoById, photos);
      });
    } else {
      renderPage(null, primaryPhoto, photoById, photos);
    }
  });

  function showNotFound() {
    notFoundEl.hidden = false;
    headingEl.textContent = "Photo not found";
    crumbEl.textContent = "Not found";
  }

  function renderPage(page, primaryPhoto, photoById, photos) {
    if (!page && !primaryPhoto) {
      showNotFound();
      return;
    }

    var title = page ? page.title : primaryPhoto.caption;
    document.title = title + " | Memories of Thurmaston";
    headingEl.textContent = title;
    crumbEl.textContent = title;

    if (primaryPhoto) {
      renderLocationBanner(primaryPhoto, photos);
      renderChronologyBanner(primaryPhoto);
      renderPhotoHero(primaryPhoto);
      renderPhotoFacts(primaryPhoto);
      renderHistorySection(primaryPhoto);
      renderKnowMore(primaryPhoto);
      renderDownloadPdf(primaryPhoto, page);
      renderDownloadPhoto(primaryPhoto);
      if (actionsEl) actionsEl.hidden = false;
      renderRelatedPhotos(primaryPhoto, photos);
      renderBackLink(primaryPhoto);
    }

    var html = page ? (page.blocks || []).map(function (block) {
      if (block.type === "text" && block.text) return renderTextBlock(block.text);
      if (block.type === "photo" && block.photoId) return renderPhotoBlock(photoById[block.photoId]);
      return "";
    }).join("") : "";

    contentEl.innerHTML = html;
  }

  // Every photo's own page now — not just ones with a hand-written
  // story — so this is the primary way a photo is viewed on the site,
  // not an add-on to a story page. Replaces the old green text banner
  // AND the separate dark-glass photo+caption panel below it with one
  // full-bleed photo doing both jobs: the caption becomes the page's
  // own <h1>, overlaid directly on the photo, instead of the same
  // image appearing twice. #place-hero itself still renders the plain
  // green-banner look by default (a Story page with no primaryPhoto at
  // all never calls this) — adding .has-photo and revealing
  // #place-hero-media is what switches it over.
  //
  // Deliberately NOT cropped (no object-fit/max-height) — the image is
  // shown at its own natural aspect ratio, full width. A numbered
  // marker's {x, y} is a plain percentage of the uploaded photo's own
  // dimensions (see renderNumberedPeople below); cropping the hero to a
  // fixed shape would shift which part of the photo sits under a given
  // percentage, silently misplacing every marker on any photo whose
  // aspect ratio doesn't match the crop. Letting the hero's height vary
  // per photo instead keeps that math exact for every photo, no
  // special-casing needed.
  function renderPhotoHero(photo) {
    if (!heroEl || !heroMediaEl || !heroImgEl) return;
    heroImgEl.src = photo.src;
    heroImgEl.alt = photo.caption || "";
    heroMediaEl.hidden = false;
    heroEl.classList.add("has-photo");
    renderZoomableImage(photo);
    renderNumberedPeople(photo);
  }

  // The facts that used to sit in the photo panel's own info column —
  // category, date, location, credit, ref, the mini-map — now a plain
  // line underneath the hero instead of a second dark-glass box next
  // to the photo. The caption itself isn't repeated here: it's already
  // the page's <h1>, above.
  function renderPhotoFacts(photo) {
    if (!factsEl) return;
    var cat = (typeof MAP_CATEGORIES !== "undefined" && MAP_CATEGORIES[photo.category]) ? MAP_CATEGORIES[photo.category].label : photo.category;
    var factParts = [cat, photo.date, photo.location];
    if (photo.credit && photo.credit !== "—") factParts.push("Credit: " + photo.credit);
    var hasLocation = typeof photo.lat === "number" && typeof photo.lng === "number";
    var mapUrl = "map.html?photo=" + encodeURIComponent(photo.id);

    factsEl.innerHTML =
      '<p class="place-photo-facts-text">' + escapeHtml(factParts.filter(Boolean).join(" · ")) + "</p>" +
      (photo.ref ? '<p class="place-photo-panel-ref">Ref: ' + escapeHtml(photo.ref) + "</p>" : "") +
      (hasLocation ? '<div class="place-mini-map" id="place-mini-map"></div>' : "") +
      (hasLocation ? '<a class="place-photo-panel-link" href="' + escapeAttr(mapUrl) + '">Explore the full map →</a>' : "");
    factsEl.hidden = false;

    if (hasLocation) renderMiniMap(photo, mapUrl);
  }

  // A group photo can have people numbered for identification — stored
  // as a plain JSON string in the photo's numberedPeople field,
  // [{number, x, y, name}, ...], x/y as percentages of the image so
  // markers stay correctly placed at any display size (added through
  // cms/photos.html's own numbering tool, which also has a name field
  // per person — see CLAUDE.md). The dots on the photo are a visual
  // map of who's who; the actual name-editing happens in the plain list
  // right below (renderNamesPanel), the same "Person N + a text field"
  // layout as the CMS, rather than a separate popover per marker —
  // requested explicitly, after an earlier per-marker-popover version,
  // as "the same way" viewers and Dad should both be able to add names.
  function renderNumberedPeople(photo) {
    var mediaEl = heroMediaEl;
    var points;
    try {
      points = photo.numberedPeople ? JSON.parse(photo.numberedPeople) : [];
    } catch (e) {
      points = [];
    }
    if (!Array.isArray(points)) points = [];
    points = points.filter(function (p) { return typeof p.number === "number" && typeof p.x === "number" && typeof p.y === "number"; });
    if (points.length === 0) return;

    if (mediaEl) {
      points.forEach(function (p) {
        var name = typeof p.name === "string" ? p.name.trim() : "";
        var marker = document.createElement("button");
        marker.type = "button";
        marker.className = "place-photo-marker";
        marker.style.left = p.x + "%";
        marker.style.top = p.y + "%";
        marker.textContent = String(p.number);
        // A known name shows as a plain hover/long-press tooltip (title)
        // rather than a label always on screen — with several people
        // numbered, permanent on-photo text for each would get crowded
        // fast. The aria-label carries the same information either way.
        if (name) {
          marker.title = name;
          marker.setAttribute("aria-label", "Number " + p.number + ": " + name);
        } else {
          marker.setAttribute("aria-label", "Number " + p.number + ", not yet named");
        }
        marker.addEventListener("click", function (e) {
          // Sits on top of the click-to-zoom image underneath it — stop
          // the click reaching that handler too, or a tap would both
          // jump to the name field below AND open the full-screen zoom.
          e.stopPropagation();
          focusNameRow(p.number);
        });
        mediaEl.appendChild(marker);
      });
    }

    renderNamesPanel(photo, points);
  }

  // Scrolls to and focuses a numbered person's row in the names list —
  // what tapping their marker on the photo does, so the photo and the
  // list read as one connected thing rather than two separate features.
  function focusNameRow(personNumber) {
    var input = document.getElementById("place-name-input-" + personNumber);
    if (!input) return;
    input.scrollIntoView({ behavior: "smooth", block: "center" });
    input.focus();
  }

  // The actual "add/correct a name" UI — one plain list, one Save
  // button, same shape as cms/photos.html's own numbering form, rather
  // than a popover per marker. Submits straight to Netlify Forms (the
  // same proven, no-backend-needed pattern submit-event-photos.html
  // already uses) as its own "name-person" form — see the hidden
  // static copy of that form in place.html, which is only there so
  // Netlify's build-time scanner finds and registers it; this panel
  // submits the real, filled-in version, in saveNames() below.
  function renderNamesPanel(photo, points) {
    if (!namesPanelEl || !namesListEl) return;
    namesListEl.innerHTML = "";
    points.forEach(function (p) {
      var row = document.createElement("div");
      row.className = "place-names-row";
      var inputId = "place-name-input-" + p.number;
      var label = document.createElement("label");
      label.setAttribute("for", inputId);
      label.textContent = "Person " + p.number;
      var input = document.createElement("input");
      input.type = "text";
      input.id = inputId;
      input.placeholder = "Name (optional)";
      input.value = typeof p.name === "string" ? p.name : "";
      input.dataset.personNumber = String(p.number);
      input.dataset.originalName = input.value;
      row.appendChild(label);
      row.appendChild(input);
      namesListEl.appendChild(row);
    });
    namesPanelEl.hidden = false;

    namesSaveBtn.onclick = function () { saveNames(photo); };
  }

  // Submits one Netlify Forms record per person whose name actually
  // changed since the panel loaded — not a single bundled submission —
  // so Dad's Netlify dashboard still reads as one plain row per person,
  // exactly like naming just one person used to look, whether a viewer
  // corrects one name or fills in five at once in a single Save.
  function saveNames(photo) {
    var inputs = Array.prototype.slice.call(namesListEl.querySelectorAll("input"));
    var changed = inputs
      .map(function (input) {
        var name = input.value.trim();
        var previousName = input.dataset.originalName || "";
        return { input: input, personNumber: input.dataset.personNumber, name: name, previousName: previousName };
      })
      .filter(function (entry) { return entry.name && entry.name !== entry.previousName; });

    if (changed.length === 0) {
      showNamesStatus("Nothing's changed to save yet.", false);
      return;
    }

    namesSaveBtn.disabled = true;
    namesSaveBtn.textContent = "Saving…";
    showNamesStatus("Saving…", false);

    var failed = false;
    changed.reduce(function (chain, entry) {
      return chain.then(function () {
        return submitPersonName(photo.id, entry.personNumber, entry.name, entry.previousName).then(function () {
          entry.input.dataset.originalName = entry.name;
        }).catch(function () { failed = true; });
      });
    }, Promise.resolve()).then(function () {
      namesSaveBtn.disabled = false;
      namesSaveBtn.textContent = "Save names";
      if (failed) {
        showNamesStatus("Something didn't send — check your connection and try again.", true);
      } else {
        showNamesStatus("Thanks — we'll take a look!", false);
      }
    });
  }

  function showNamesStatus(message, isError) {
    if (!namesStatusEl) return;
    namesStatusEl.hidden = false;
    namesStatusEl.textContent = message;
    namesStatusEl.style.color = isError ? "#9b2c2c" : "";
  }

  // previousName (blank if there wasn't one) rides along as its own
  // field purely so whoever reviews this submission in the Netlify
  // dashboard can see it was a correction ("was X, suggested Y") rather
  // than guessing from the name alone.
  function submitPersonName(photoId, personNumber, name, previousName) {
    var body = new URLSearchParams({
      "form-name": "name-person",
      "photo-id": photoId,
      "person-number": String(personNumber),
      "name": name,
      "previous-name": previousName || ""
    });
    return fetch("/", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: body.toString() })
      .then(function (res) {
        if (!res.ok) throw new Error("Form submission failed");
      });
  }

  // Click the main photo to open it full-screen with zoom/pan — added
  // for a high-resolution aerial shot where the detail is worth
  // examining closely, but wired up for every photo rather than just
  // that category, since it's generally useful. Built on vendor/panzoom
  // (see css/style.css's .place-zoom-overlay comment for why a vendored
  // library rather than hand-rolled pinch-zoom). The panzoom instance
  // is created once (on first open) and reused on later opens — cheap
  // to keep around, and avoids leaking a fresh set of drag/wheel/touch
  // listeners every time the overlay is reopened.
  var zoomInstance = null;
  function renderZoomableImage(photo) {
    var trigger = heroImgEl;
    if (!trigger || !zoomOverlay || typeof panzoom === "undefined") return;

    trigger.setAttribute("role", "button");
    trigger.setAttribute("tabindex", "0");
    trigger.setAttribute("aria-label", "View full-screen, zoomable");
    trigger.onclick = openZoom;
    trigger.onkeydown = function (e) {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openZoom();
      }
    };

    function openZoom() {
      zoomImage.src = photo.src;
      zoomImage.alt = photo.caption;
      zoomOverlay.classList.add("open");
      document.body.style.overflow = "hidden";
      if (!zoomInstance) {
        zoomInstance = panzoom(zoomImage, {
          maxZoom: 6,
          minZoom: 1,
          bounds: true,
          boundsPadding: 0.15,
          zoomDoubleClickSpeed: 1
        });
      } else {
        zoomInstance.moveTo(0, 0);
        zoomInstance.zoomAbs(0, 0, 1);
      }
    }
  }

  function closeZoom() {
    if (!zoomOverlay) return;
    zoomOverlay.classList.remove("open");
    document.body.style.overflow = "";
  }

  if (zoomOverlay) {
    zoomCloseBtn.onclick = closeZoom;
    zoomOverlay.addEventListener("click", function (e) {
      // .place-zoom-stage fills the whole overlay (it's just a
      // flex-centering wrapper around the image), so a click on the
      // empty area around the photo lands on the stage, not the
      // overlay div itself — treat either as "clicked the backdrop."
      // panzoom is attached to the <img> itself, not the stage, so a
      // pan-drag always starts (and, since the image tracks the
      // cursor, also ends) with the image as the event target — this
      // only fires for a genuine click on empty space, not a drag
      // release. Verified directly (Playwright: drag the image, then
      // release over backdrop space — overlay stays open).
      if (e.target === zoomOverlay || e.target === zoomStage) closeZoom();
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && zoomOverlay.classList.contains("open")) closeZoom();
    });
    zoomInBtn.onclick = function () {
      if (zoomInstance) zoomInstance.smoothZoom(zoomStage.clientWidth / 2, zoomStage.clientHeight / 2, 1.5);
    };
    zoomOutBtn.onclick = function () {
      if (zoomInstance) zoomInstance.smoothZoom(zoomStage.clientWidth / 2, zoomStage.clientHeight / 2, 1 / 1.5);
    };
    zoomResetBtn.onclick = function () {
      if (zoomInstance) {
        zoomInstance.moveTo(0, 0);
        zoomInstance.zoomAbs(0, 0, 1);
      }
    };
  }

  // A small, non-interactive preview map right on the photo's own
  // page — showing the building's actual location was a feature
  // people liked on the old homepage map, so rather than only offer a
  // text link through to map.html, this puts a real (if tiny) map
  // right here too. Deliberately not pannable/zoomable (dragging,
  // scroll-zoom and double-click-zoom all off) — it's a preview, not a
  // navigable map; clicking it goes to map.html?photo=ID for the real
  // thing, same as the text link below it. Reuses the same
  // .map-pin/.map-pin-icon marker styling as map.html/category.html so
  // a pin looks identical wherever it's seen.
  function renderMiniMap(photo, mapUrl) {
    var el = document.getElementById("place-mini-map");
    if (!el || typeof L === "undefined") return;

    var map = L.map(el, {
      center: [photo.lat, photo.lng],
      zoom: 16,
      zoomControl: false,
      scrollWheelZoom: false,
      dragging: false,
      doubleClickZoom: false,
      attributionControl: false,
      keyboard: false
    });
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap contributors'
    }).addTo(map);

    var color = (typeof MAP_CATEGORIES !== "undefined" && MAP_CATEGORIES[photo.category]) ? MAP_CATEGORIES[photo.category].color : "#2f6f9e";
    var icon = L.divIcon({
      className: "map-pin-icon",
      html: '<span class="map-pin" style="--pin-color:' + color + '"></span>',
      iconSize: [26, 34],
      iconAnchor: [13, 34],
      popupAnchor: [0, -30]
    });
    L.marker([photo.lat, photo.lng], { icon: icon, keyboard: false }).addTo(map);

    el.style.cursor = "pointer";
    el.setAttribute("role", "link");
    el.setAttribute("aria-label", "View on the full interactive map");
    el.addEventListener("click", function () { location.href = mapUrl; });
  }

  // Its own full-width, light-background section — easier to read a
  // longer paragraph there than crammed into the facts panel's narrow
  // dark info column alongside the terser caption/date/credit/ref facts.
  function renderHistorySection(photo) {
    if (!historyEl || !photo.history) return;
    historyEl.innerHTML = "<h2>History</h2>" + formatMultilineText(photo.history);
    historyEl.hidden = false;
    historyEl.classList.add("visible");
  }

  // "Know more" is a button that opens a small popup with the form,
  // rather than a form that's always on the page — most visitors are
  // just here to look, and the always-open form was a lot of the page
  // before they get to the photo's own story.
  function renderKnowMore(photo) {
    if (!knowMoreBtn || !knowMoreModal) return;
    knowMoreModal.querySelector(".place-know-more-body").innerHTML = renderSubmitForm(photo);
    knowMoreBtn.hidden = false;

    knowMoreBtn.onclick = function () { openKnowMoreModal(photo); };
    knowMoreModal.querySelector(".place-know-more-close").onclick = closeKnowMore;
    knowMoreModal.addEventListener("click", function (e) {
      if (e.target === knowMoreModal) closeKnowMore();
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") closeKnowMore();
    });
  }

  function openKnowMoreModal(photo) {
    if (!knowMoreModal) return;
    knowMoreModal.querySelector(".place-know-more-body").innerHTML = renderSubmitForm(photo);
    knowMoreModal.classList.add("open");
  }

  function closeKnowMore() {
    knowMoreModal.classList.remove("open");
  }

  // One-click PDF via a locally vendored jsPDF (vendor/jspdf, same
  // pattern as Leaflet) — builds the file by hand (title, photo, facts,
  // History, any linked Story page text) rather than rendering the live
  // DOM to an image, so the result is small, crisp at any zoom, and its
  // text is actually selectable/searchable in a PDF reader. Opens in a
  // viewer tab rather than forcing a download — see openPdfInViewer in
  // js/pdf-helpers.js (shared with location.html's own "View / Print
  // PDF" for a place's whole timeline) for why and how.
  // A plain link to the original image file — no processing, no popup,
  // just the same file the <img> above already loads. The `download`
  // attribute's filename is a readable one built from the caption
  // (same slugifying helper the PDF button already uses), not the raw
  // uploaded filename, which is often just a camera/Drive-assigned code.
  function renderDownloadPhoto(photo) {
    if (!downloadPhotoBtn) return;
    downloadPhotoBtn.href = photo.src;
    var ext = (photo.src.match(/\.[^.]+$/) || [".jpg"])[0];
    downloadPhotoBtn.setAttribute("download", pdfFilenameBase(photo.caption || photo.id) + ext);
  }

  function renderDownloadPdf(photo, page) {
    if (!downloadPdfBtn) return;
    downloadPdfBtn.onclick = function () {
      openPdfInViewer(function () {
        return Promise.all([
          loadImageElement(photo.src).catch(function () { return null; }),
          buildQrPngDataUrl(photoPageUrl(photo))
        ]).then(function (results) {
          return buildPhotoPdf(photo, page, results[0], results[1]);
        });
      }, pdfFilenameBase(photo.caption || photo.id) + ".pdf", downloadPdfBtn, photo.caption);
    };
  }

  // Absolute, not relative — this ends up in a QR code someone scans
  // from a printed page with no browser context to resolve a relative
  // URL against.
  function photoPageUrl(photo) {
    return SITE_URL + "/place.html?photo=" + encodeURIComponent(photo.id);
  }

  function buildPhotoPdf(photo, page, img, qrDataUrl) {
    var doc = new window.jspdf.jsPDF({ unit: "mm", format: "a4" });
    // A human-readable title, not the slugified filename — Chrome's
    // built-in PDF viewer uses this for both the browser tab title and
    // the filename it suggests when someone clicks its own save icon,
    // so this is what makes "open in a viewer, let them decide whether
    // to save" (rather than an immediate forced download) still end up
    // with a sensible filename if they do save it.
    doc.setProperties({ title: photo.caption || pdfFilenameBase(photo.caption || photo.id) });
    var pageWidth = doc.internal.pageSize.getWidth();
    var margin = 18;
    var maxWidth = pageWidth - margin * 2;
    var y = margin;

    // A small QR code in the top-right corner of a printed page, so
    // someone holding a paper copy can scan straight back to this photo
    // online — printed on the first page only, same as a letterhead.
    var qrSize = 26;
    var titleMaxWidth = maxWidth;
    if (qrDataUrl) {
      titleMaxWidth = maxWidth - qrSize - 6;
      doc.addImage(qrDataUrl, "PNG", pageWidth - margin - qrSize, margin, qrSize, qrSize);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(7);
      doc.setTextColor(120);
      var qrCaptionX = pageWidth - margin - qrSize / 2;
      doc.text("Scan to view online", qrCaptionX, margin + qrSize + 4, { align: "center" });
      // The site's content can change after this PDF is downloaded —
      // this date, next to the "scan for the live version" QR code, is
      // what tells someone reading a printed copy later that it might
      // be out of date, and exactly how to check.
      doc.text("Downloaded " + downloadedDateLabel(), qrCaptionX, margin + qrSize + 8, { align: "center" });
      doc.setTextColor(0);
    }

    doc.setFont("helvetica", "bold");
    doc.setFontSize(18);
    var titleLines = doc.splitTextToSize(photo.caption || "Untitled photo", titleMaxWidth);
    doc.text(titleLines, margin, y);
    y += titleLines.length * 8 + 4;
    if (qrDataUrl) y = Math.max(y, margin + qrSize + 13);

    if (img) {
      var ratio = img.naturalHeight / img.naturalWidth;
      var imgWidth = maxWidth;
      var imgHeight = imgWidth * ratio;
      var maxImgHeight = 120;
      if (imgHeight > maxImgHeight) {
        imgHeight = maxImgHeight;
        imgWidth = imgHeight / ratio;
      }
      y = ensureSpace(doc, y, imgHeight, margin);
      doc.addImage(img, guessImageFormat(photo.src), margin, y, imgWidth, imgHeight);
      y += imgHeight + 8;
    }

    doc.setFont("helvetica", "normal");
    doc.setFontSize(11);
    var cat = (typeof MAP_CATEGORIES !== "undefined" && MAP_CATEGORIES[photo.category]) ? MAP_CATEGORIES[photo.category].label : photo.category;
    var facts = [
      [photo.date, photo.location].filter(Boolean).join("  ·  "),
      [cat, photo.credit && photo.credit !== "—" ? "Credit: " + photo.credit : ""].filter(Boolean).join("  ·  "),
      photo.ref ? "Ref: " + photo.ref : ""
    ].filter(Boolean);
    facts.forEach(function (line) {
      y = ensureSpace(doc, y, 6, margin);
      doc.text(line, margin, y);
      y += 6;
    });
    y += 4;

    if (photo.history) {
      y = addPdfHeading(doc, "History", margin, y);
      y = addPdfParagraph(doc, photo.history, margin, y, maxWidth);
    }

    if (page && page.blocks) {
      page.blocks.forEach(function (block) {
        if (block.type === "text" && block.text) {
          y = addPdfParagraph(doc, block.text, margin, y, maxWidth);
        }
      });
    }

    // Stamped on every page (not just the last) — ensureSpace() can add
    // more than one for a photo with a long History or story, and the
    // contact line should still be there wherever the PDF gets printed
    // from or how far someone scrolls.
    stampPdfFooter(doc, margin);

    return doc;
  }

  // Same fields as before — just now shown inside a popup instead of
  // always on the page. Still not wired to a backend, see the note in
  // the form itself. (Naming a numbered person in a group photo used
  // to reuse this same popup, pre-filled — it now has its own much
  // simpler, actually-working inline popover instead; see
  // openNamePersonInline() below.)
  function renderSubmitForm(photo) {
    var refValue = photo.ref || photo.caption || photo.id;
    var intro = "Have a date, a name, a story, or another photo of the same place? Tell us and we'll add it.";
    return (
      "<h4>Know more about this photo?</h4>" +
      "<p>" + escapeHtml(intro) + "</p>" +
      '<form class="stack" action="#" method="post">' +
        '<input type="hidden" name="photo-id" value="' + escapeAttr(photo.id) + '">' +
        "<div>" +
          '<label for="place-submit-ref">About this photo</label>' +
          '<input type="text" id="place-submit-ref" name="photo-ref" value="' + escapeAttr(refValue) + '" readonly>' +
        "</div>" +
        "<div>" +
          '<label for="place-submit-name">Your name</label>' +
          '<input type="text" id="place-submit-name" name="name" required>' +
        "</div>" +
        "<div>" +
          '<label for="place-submit-email">Email (kept private)</label>' +
          '<input type="email" id="place-submit-email" name="email">' +
        "</div>" +
        "<div>" +
          '<label for="place-submit-message">What do you know, or want to share?</label>' +
          '<textarea id="place-submit-message" name="message" rows="3" required></textarea>' +
        "</div>" +
        "<div>" +
          '<label for="place-submit-photo">Photo (optional)</label>' +
          '<input type="file" id="place-submit-photo" name="photo" accept="image/*">' +
        "</div>" +
        '<button class="btn btn-primary" type="submit">Submit</button>' +
        '<p style="font-size:0.75rem;color:#c7d9c9;margin:0">This form isn\'t connected to a mailbox yet — wire it up to your preferred form handler (e.g. Netlify Forms, Formspree) before going live.</p>' +
      "</form>"
    );
  }

  function renderBackLink(photo) {
    if (!backLinkEl) return;
    var cat = (typeof MAP_CATEGORIES !== "undefined" && MAP_CATEGORIES[photo.category]) ? MAP_CATEGORIES[photo.category].label : photo.category;
    backLinkEl.textContent = "← Back to " + cat;
    backLinkEl.href = "category.html?cat=" + encodeURIComponent(photo.category);
    backLinkEl.hidden = false;
  }

  // A prominent link near the top of the page to that place's own
  // timeline (location.html) — added because the "More photos from…"
  // grid further down the page (renderRelatedPhotos, below) turned out
  // to be too easy to miss: two real photos of the same building
  // (the Harrow Inn, 1913 and 2002) were correctly cross-linked by it,
  // but that wasn't obvious enough to actually be found. Only shown
  // when there's more than one photo at this same place — grouped by
  // placeKey (js/main.js: matching GPS coordinates first, Location
  // text only as a fallback — see its comment for why) — a lone photo
  // has no timeline to link to. Same rule as renderRelatedPhotos —
  // deliberately not deduplicated between the two functions since they
  // serve different purposes (a quick top-of-page nudge vs the full
  // list of thumbnails) and would be awkward to share without also
  // coupling their render timing.
  function renderLocationBanner(photo, photos) {
    if (!locationBannerEl) return;
    var key = placeKey(photo);
    if (!key) return;
    var siblings = photos.filter(function (p) { return placeKey(p) === key; });
    if (siblings.length < 2) return;

    var label = placeLabel(photo, siblings);
    locationBannerEl.href = "location.html?loc=" + encodeURIComponent(key);
    locationBannerEl.innerHTML =
      "This is one of " + siblings.length + " photos of <strong>" + escapeHtml(label) + "</strong> — see the full history and timeline →";
    locationBannerEl.hidden = false;
  }

  // A quick nudge to that year's own page (year.html?year=X — the
  // Village Chronology entry, plus any other photos/events sharing it,
  // see js/year.js) — only shown when extractYear can actually pull a
  // real year out of this photo's own Date field (so a photo still on
  // the "Added <Month> <Year>" placeholder, or with no date at all,
  // doesn't link to a year that isn't really its own). Same eye-catching
  // banner style as the location nudge above, for the same reason: a
  // plain text link here was the thing that went unnoticed before.
  function renderChronologyBanner(photo) {
    if (!chronologyBannerEl) return;
    var year = extractYear(photo.date);
    if (!year) return;
    chronologyBannerEl.href = "year.html?year=" + encodeURIComponent(year);
    chronologyBannerEl.innerHTML = "See everything from <strong>" + year + "</strong> →";
    chronologyBannerEl.hidden = false;
  }

  // Other photos at the same place (placeKey, see above) — quietly
  // shows nothing when this photo has neither coordinates nor a
  // Location, rather than guessing at a fuzzy match.
  function renderRelatedPhotos(photo, photos) {
    if (!relatedEl) return;
    var key = placeKey(photo);
    if (!key) return;
    var others = photos.filter(function (p) { return p.id !== photo.id && placeKey(p) === key; });
    if (others.length === 0) return;

    var label = placeLabel(photo, others);
    var grid = others.map(function (p) { return renderPhotoBlock(p); }).join("");
    relatedEl.innerHTML =
      "<h2>More photos from " + escapeHtml(label) + "</h2>" +
      '<div class="place-related-grid">' + grid + "</div>";
    relatedEl.hidden = false;
    relatedEl.classList.add("visible");
  }

  // A human-readable name for a place-key group — this photo's own
  // Location text if it has one, otherwise the first sibling's (a
  // coordinate-only match can still pull in a photo that has Location
  // text even when this one doesn't), otherwise a plain fallback for
  // the rare case where nobody in the group has typed one at all.
  function placeLabel(photo, group) {
    if (photo.location) return photo.location;
    for (var i = 0; i < group.length; i++) {
      if (group[i].location) return group[i].location;
    }
    return "this place";
  }

  function renderPhotoBlock(photo) {
    if (!photo) return "";
    var url = "place.html?photo=" + encodeURIComponent(photo.id);
    return (
      '<a class="place-photo-block" href="' + url + '">' +
        '<img src="' + photo.src + '" alt="' + escapeHtml(photo.caption) + '" loading="lazy">' +
        '<span class="place-photo-caption">' + escapeHtml(photo.caption) + "</span>" +
      "</a>"
    );
  }

  // Text blocks come from a WYSIWYG-ish editor, not raw HTML — the whole
  // string is HTML-escaped first (so nothing typed there can inject
  // markup), then a small, deliberately limited set of patterns
  // (**bold**, *italic*, [text](url), blank-line paragraphs) is layered
  // back on top as real tags.
  function renderTextBlock(rawText) {
    var escaped = escapeHtml(rawText);
    return escaped.split(/\n{2,}/).map(function (para) {
      return "<p>" + renderInline(para).replace(/\n/g, "<br>") + "</p>";
    }).join("");
  }

  function renderInline(text) {
    text = text.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, function (match, label, url) {
      if (/^javascript:/i.test(url)) return label;
      var external = /^https?:\/\//i.test(url);
      return '<a href="' + escapeAttr(url) + '"' + (external ? ' target="_blank" rel="noopener"' : "") + ">" + label + "</a>";
    });
    text = text.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    text = text.replace(/\*([^*]+)\*/g, "<em>$1</em>");
    return text;
  }

  function escapeAttr(str) {
    return String(str).replace(/"/g, "&quot;");
  }
});
