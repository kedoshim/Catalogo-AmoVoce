import { products, extras } from "../products/products-catalogo.js";
import { activeCampaign } from "./campaign.config.js";
import { googleProfile } from "../products/reviews.js";
import { icon } from "./icons.js";
import {
  createPictureElement,
  setImageWithFallback,
  toWebpPath,
  parsePrice,
  formatPrice,
  applyCardSurcharge,
  buildWhatsAppUrl
} from "./media.js";

function preloadImageSrc(src) {
  const preferred = toWebpPath(src, "full");
  return new Promise((resolve) => {
    const loader = new Image();
    loader.onload = () => {
      if (typeof loader.decode === "function") {
        loader.decode().then(() => resolve(preferred)).catch(() => resolve(preferred));
      } else {
        resolve(preferred);
      }
    };
    loader.onerror = () => {
      const fallback = new Image();
      fallback.onload = () => resolve(src);
      fallback.onerror = () => resolve(src);
      fallback.src = src;
    };
    loader.src = preferred;
  });
}

function attachSwipe(el, { onSwipeLeft, onSwipeRight, threshold = 40 }) {
  let startX = 0;
  let startY = 0;
  let tracking = false;

  el.addEventListener(
    "touchstart",
    (e) => {
      if (e.touches.length !== 1) return;
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
      tracking = true;
    },
    { passive: true }
  );

  el.addEventListener(
    "touchend",
    (e) => {
      if (!tracking || e.changedTouches.length !== 1) return;
      tracking = false;
      const dx = e.changedTouches[0].clientX - startX;
      const dy = e.changedTouches[0].clientY - startY;
      if (Math.abs(dx) < threshold || Math.abs(dx) <= Math.abs(dy)) return;
      if (dx < 0) onSwipeLeft();
      else onSwipeRight();
    },
    { passive: true }
  );
}

let toastTimer = null;
function showToast(message) {
  const toast = document.getElementById("status-toast");
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add("is-visible");
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.classList.remove("is-visible");
  }, 3200);
}

function getRelatedProducts(currentProduct, maxCount = 3) {
  const seasonalIds = new Set(activeCampaign?.seasonalProductIds || []);
  const visiblePool = products.filter((p) => {
    if (p.id === currentProduct.id) return false;
    if (!activeCampaign?.enabled && seasonalIds.has(p.id) && currentProduct.category !== "natal") {
      return false;
    }
    return true;
  });

  const sameCategory = visiblePool.filter((p) => p.category === currentProduct.category);

  if (sameCategory.length >= 2) {
    return sameCategory.slice(0, maxCount);
  }

  const currentPrice = parsePrice(currentProduct.price);
  const usedIds = new Set(sameCategory.map((p) => p.id));
  const byPriceProximity = visiblePool
    .filter((p) => !usedIds.has(p.id))
    .sort((a, b) => Math.abs(parsePrice(a.price) - currentPrice) - Math.abs(parsePrice(b.price) - currentPrice));

  return [...sameCategory, ...byPriceProximity].slice(0, maxCount);
}

document.addEventListener("DOMContentLoaded", () => {
  const root = document.getElementById("product-detail-root");
  const floatingCta = document.getElementById("floating-cta-whatsapp");
  const floatingCtaLabel = document.getElementById("floating-cta-label");
  const lightbox = document.getElementById("image-lightbox");
  const lightboxContent = document.getElementById("lightbox-content");
  const lightboxImg = document.getElementById("lightbox-image");
  const lightboxCounter = document.getElementById("lightbox-counter");
  const lightboxClose = document.getElementById("lightbox-close");
  const lightboxPrev = document.getElementById("lightbox-prev");
  const lightboxNext = document.getElementById("lightbox-next");
  const lightboxOverlay = document.getElementById("lightbox-overlay");
  const backBtn = document.getElementById("btn-back");
  const brandLink = document.getElementById("brand-link");

  if (!root) {
    console.error("Elemento #product-detail-root não encontrado");
    return;
  }

  const LEGACY_PRODUCT_IDS = {
    "simples-amor": "manha-feliz"
  };

  const urlParams = new URLSearchParams(window.location.search);
  const rawProductId = urlParams.get("id");
  const productId = LEGACY_PRODUCT_IDS[rawProductId] || rawProductId;
  const from = urlParams.get("from");
  const product = products.find((p) => p.id === productId);

  // Retorno inteligente preservando o card de origem
  if (from === "natal") {
    if (backBtn) {
      backBtn.href = product ? `natal.html#card-${product.id}` : "natal.html";
      const labelSpan = backBtn.querySelector("span:last-child");
      if (labelSpan) labelSpan.textContent = "Voltar para o Especial de Natal";
    }
    if (brandLink) {
      brandLink.href = "natal.html";
    }
  } else if (backBtn && product) {
    backBtn.href = `index.html#card-${product.id}`;
  }

  // 1. Produto não encontrado
  if (!product) {
    document.title = "Cesta não encontrada | Amo Você Cestas";
    if (floatingCta) floatingCta.style.display = "none";
    root.innerHTML = `
      <div class="product-not-found">
        <h2>Cesta não encontrada</h2>
        <p>Não encontramos a cesta solicitada. Que tal explorar todas as opções em nosso catálogo completo?</p>
        <a href="index.html" class="btn-primary-detail">Ver todas as cestas</a>
      </div>
    `;
    return;
  }

  // 2. SEO e tema sazonal
  document.title = `${product.title} | Amo Você Cestas`;
  if (product.category === "natal") {
    document.body.classList.add("detail-natal-theme");
    const topbarEl = document.querySelector(".detail-topbar");
    const ginghamBar = document.createElement("div");
    ginghamBar.className = "detail-natal-gingham-bar";
    ginghamBar.setAttribute("aria-hidden", "true");
    if (topbarEl && topbarEl.parentNode) {
      topbarEl.parentNode.insertBefore(ginghamBar, topbarEl.nextSibling);
      const syncGinghamOffset = () => {
        ginghamBar.style.marginTop = `${topbarEl.offsetHeight}px`;
      };
      syncGinghamOffset();
      window.addEventListener("resize", syncGinghamOffset, { passive: true });
    }
  }

  // 3. Estado do Mini-Montador e Galeria
  const basePrice = parsePrice(product.price);
  const allowedSet = Array.isArray(product.allowedExtras) ? new Set(product.allowedExtras) : null;
  const unavailableSet = new Set(product.unavailableExtras || []);
  const availableExtras = Array.isArray(extras)
    ? extras.filter((extra) => (allowedSet ? allowedSet.has(extra.id) : !unavailableSet.has(extra.id)))
    : [];

  let paymentMethod = "pix";
  const selectedExtraIds = new Set();
  let currentIndex = 0;
  let swapToken = 0;

  const computeTotals = () => {
    const chosenExtras = availableExtras.filter((extra) => selectedExtraIds.has(extra.id));
    const extrasSum = chosenExtras.reduce((acc, extra) => acc + parsePrice(extra.price), 0);
    const pixTotal = Math.round((basePrice + extrasSum) * 100) / 100;
    const cardTotal = applyCardSurcharge(pixTotal);
    const activeTotal = paymentMethod === "card" ? cardTotal : pixTotal;
    return { chosenExtras, extrasSum, pixTotal, cardTotal, activeTotal };
  };

  const buildOrderMessage = () => {
    const { chosenExtras, activeTotal } = computeTotals();
    const isNatal = product.category === "natal";
    const lines = [
      isNatal
        ? `Olá! Quero encomendar a cesta de Natal ${product.title} (R$ ${product.price}).`
        : `Olá! Quero encomendar a cesta ${product.title} (R$ ${product.price}).`
    ];
    if (chosenExtras.length > 0) {
      const extrasList = chosenExtras.map((e) => `${e.title} (R$ ${e.price})`).join(", ");
      lines.push(`Adicionais: ${extrasList}.`);
    }
    const paymentLabel = paymentMethod === "card" ? "Cartão de crédito (+6%)" : "Pix à vista";
    lines.push(`Forma de pagamento: ${paymentLabel}.`);
    lines.push(`Total estimado: R$ ${formatPrice(activeTotal)}.`);
    lines.push("Qual a disponibilidade para entrega?");
    return lines.join(" ");
  };

  // 4. Estrutura Superior (2 colunas)
  root.innerHTML = "";
  const heroGrid = document.createElement("section");
  heroGrid.className = "detail-hero-grid";

  // --- Coluna Esquerda: Galeria ---
  const galleryCol = document.createElement("div");
  galleryCol.className = "detail-gallery-col";

  const galleryStage = document.createElement("div");
  galleryStage.className = "gallery-stage";

  const mainWrapper = document.createElement("button");
  mainWrapper.type = "button";
  mainWrapper.className = "main-photo-wrapper";
  mainWrapper.setAttribute("aria-label", `Ampliar foto 1 de ${product.images.length} de ${product.title}`);
  mainWrapper.setAttribute("title", "Ampliar foto");

  const mainPicture = document.createElement("picture");
  const mainSource = document.createElement("source");
  mainSource.type = "image/webp";
  mainSource.srcset = toWebpPath(product.images[0], "full");

  const mainImg = document.createElement("img");
  mainImg.className = `main-photo${product.category === "natal" ? " natal-detail-photo" : ""}`;
  mainImg.alt = product.title;
  mainImg.decoding = "async";
  mainImg.setAttribute("fetchpriority", "high");

  const syncMainPhotoOrientation = () => {
    if (!mainImg.naturalWidth || !mainImg.naturalHeight) return;
    const isLandscape = mainImg.naturalWidth > mainImg.naturalHeight;
    mainImg.classList.toggle("is-landscape-photo", isLandscape);
    mainWrapper.classList.toggle("has-landscape-photo", isLandscape);
  };

  mainImg.addEventListener("load", syncMainPhotoOrientation);
  setImageWithFallback(mainImg, product.images[0]);
  if (mainImg.complete && mainImg.naturalWidth > 0) {
    syncMainPhotoOrientation();
  }

  mainPicture.appendChild(mainSource);
  mainPicture.appendChild(mainImg);

  const zoomHint = document.createElement("span");
  zoomHint.className = "zoom-hint";
  zoomHint.innerHTML = `${icon("zoomIn")}<span>Ampliar</span>`;

  mainWrapper.appendChild(mainPicture);
  mainWrapper.appendChild(zoomHint);
  galleryStage.appendChild(mainWrapper);

  let galleryCounter = null;
  const thumbButtons = [];

  if (product.images.length > 1) {
    galleryCounter = document.createElement("span");
    galleryCounter.className = "gallery-counter";
    galleryCounter.setAttribute("aria-live", "polite");
    galleryCounter.textContent = `1 / ${product.images.length}`;
    galleryStage.appendChild(galleryCounter);

    const prevGalleryBtn = document.createElement("button");
    prevGalleryBtn.type = "button";
    prevGalleryBtn.className = "gallery-nav-btn gallery-prev";
    prevGalleryBtn.setAttribute("aria-label", "Foto anterior");
    prevGalleryBtn.innerHTML = icon("chevronLeft");

    const nextGalleryBtn = document.createElement("button");
    nextGalleryBtn.type = "button";
    nextGalleryBtn.className = "gallery-nav-btn gallery-next";
    nextGalleryBtn.setAttribute("aria-label", "Próxima foto");
    nextGalleryBtn.innerHTML = icon("chevronRight");

    prevGalleryBtn.addEventListener("click", () => selectPhoto(currentIndex - 1));
    nextGalleryBtn.addEventListener("click", () => selectPhoto(currentIndex + 1));

    galleryStage.appendChild(prevGalleryBtn);
    galleryStage.appendChild(nextGalleryBtn);
  }

  galleryCol.appendChild(galleryStage);

  let thumbsGrid = null;
  if (product.images.length > 1) {
    thumbsGrid = document.createElement("div");
    thumbsGrid.className = "thumbnails-grid";

    product.images.forEach((imgSrc, index) => {
      const thumbBtn = document.createElement("button");
      thumbBtn.className = `thumbnail-btn${index === 0 ? " active" : ""}`;
      thumbBtn.type = "button";
      thumbBtn.setAttribute("aria-label", `Ver foto ${index + 1} de ${product.images.length}`);
      if (index === 0) thumbBtn.setAttribute("aria-current", "true");

      const pic = createPictureElement(imgSrc, {
        alt: `Miniatura ${index + 1} de ${product.title}`,
        className: product.category === "natal" ? "natal-detail-photo" : "",
        sizes: "120px",
        width: 120,
        height: 120,
        loading: index < 4 ? "eager" : "lazy"
      });
      const thumbImg = pic.querySelector("img");
      const syncThumbOrientation = () => {
        if (!thumbImg.naturalWidth || !thumbImg.naturalHeight) return;
        const isLandscape = thumbImg.naturalWidth > thumbImg.naturalHeight;
        thumbBtn.classList.toggle("thumbnail-btn-landscape", isLandscape);
        thumbImg.classList.toggle("is-landscape-thumb", isLandscape);
      };
      thumbImg.addEventListener("load", syncThumbOrientation);
      if (thumbImg.complete && thumbImg.naturalWidth > 0) syncThumbOrientation();

      thumbBtn.appendChild(pic);
      thumbBtn.addEventListener("click", () => selectPhoto(index));
      thumbButtons.push(thumbBtn);
      thumbsGrid.appendChild(thumbBtn);
    });

    galleryCol.appendChild(thumbsGrid);
  }

  function updateLightboxView() {
    if (!lightbox || !lightboxImg) return;
    const src = product.images[currentIndex];
    const token = ++swapToken;
    preloadImageSrc(src).then((resolved) => {
      if (token !== swapToken) return;
      lightboxImg.src = resolved;
      lightboxImg.alt = `${product.title} — foto ${currentIndex + 1} de ${product.images.length}`;
    });
    if (lightboxCounter) {
      lightboxCounter.textContent = `${currentIndex + 1} / ${product.images.length}`;
    }
    const showNav = product.images.length > 1;
    if (lightboxPrev) lightboxPrev.hidden = !showNav;
    if (lightboxNext) lightboxNext.hidden = !showNav;
  }

  function selectPhoto(nextIdx) {
    const total = product.images.length;
    currentIndex = ((nextIdx % total) + total) % total;
    const imgSrc = product.images[currentIndex];
    const token = ++swapToken;

    mainWrapper.setAttribute("aria-label", `Ampliar foto ${currentIndex + 1} de ${total} de ${product.title}`);
    if (galleryCounter) galleryCounter.textContent = `${currentIndex + 1} / ${total}`;

    thumbButtons.forEach((btn, idx) => {
      const isActive = idx === currentIndex;
      btn.classList.toggle("active", isActive);
      if (isActive) {
        btn.setAttribute("aria-current", "true");
        btn.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
      } else {
        btn.removeAttribute("aria-current");
      }
    });

    preloadImageSrc(imgSrc).then((resolved) => {
      if (token !== swapToken) return;
      mainSource.srcset = resolved.endsWith(".webp") ? resolved : "";
      mainImg.src = resolved;
      if (mainImg.complete && mainImg.naturalWidth > 0) {
        syncMainPhotoOrientation();
      }
    });

    if (lightbox && lightbox.classList.contains("active")) {
      updateLightboxView();
    }
  }

  if (product.images.length > 1) {
    attachSwipe(galleryStage, {
      onSwipeLeft: () => selectPhoto(currentIndex + 1),
      onSwipeRight: () => selectPhoto(currentIndex - 1)
    });
  }

  // --- Coluna Direita: Informações Comerciais & Mini-Montador ---
  const infoCol = document.createElement("div");
  infoCol.className = "detail-info-col";

  const badgeRow = document.createElement("div");
  badgeRow.className = "detail-badge-row";

  const catChip = document.createElement("span");
  catChip.className = "detail-category-chip";
  catChip.textContent = product.categoryName;
  badgeRow.appendChild(catChip);

  if (product.tag) {
    const tagBadge = document.createElement("span");
    tagBadge.className = "detail-strategic-tag";
    tagBadge.textContent = product.tag;
    badgeRow.appendChild(tagBadge);
  }

  if (product.secondaryTag) {
    const secBadge = document.createElement("span");
    secBadge.className = "detail-strategic-tag detail-strategic-tag-secondary";
    secBadge.textContent = product.secondaryTag;
    badgeRow.appendChild(secBadge);
  }

  const title = document.createElement("h1");
  title.className = "detail-title";
  title.textContent = product.title;

  const tagline = document.createElement("p");
  tagline.className = "detail-tagline";
  tagline.textContent = `“${product.tagline}”`;

  const desc = document.createElement("p");
  desc.className = "detail-description";
  desc.textContent = product.description;

  // Box de Preço + Seletor Pix / Cartão (+6%)
  const priceBox = document.createElement("div");
  priceBox.className = "detail-price-box";
  priceBox.innerHTML = `
    <div class="detail-price-label" id="price-box-label">Total estimado</div>
    <div class="detail-price-value" id="detail-price-value">R$ ${product.price}</div>
    <div class="detail-price-breakdown" id="detail-price-breakdown" aria-live="polite"></div>
    <div class="payment-toggle" role="radiogroup" aria-label="Forma de pagamento">
      <button type="button" class="payment-option" role="radio" data-method="pix" aria-checked="true">
        <span class="payment-option-title">Pix à vista</span>
        <span class="payment-option-amount" id="pix-option-amount">R$ ${product.price}</span>
      </button>
      <button type="button" class="payment-option" role="radio" data-method="card" aria-checked="false">
        <span class="payment-option-title">Cartão (+6%)</span>
        <span class="payment-option-amount" id="card-option-amount">R$ ${formatPrice(applyCardSurcharge(basePrice))}</span>
      </button>
    </div>
    ${availableExtras.length > 0 ? `<a href="#detail-extras-section" class="customize-jump-link">${icon("plus")}<span>Personalizar com adicionais</span></a>` : ""}
  `;

  // Ações principais (Pedir no WhatsApp + Compartilhar)
  const actionsWrap = document.createElement("div");
  actionsWrap.className = "detail-actions-row";

  const orderBtn = document.createElement("a");
  orderBtn.className = "btn-whatsapp-order";
  orderBtn.href = buildWhatsAppUrl(buildOrderMessage());
  orderBtn.target = "_blank";
  orderBtn.rel = "noopener noreferrer";
  orderBtn.innerHTML = `${icon("whatsapp")}<span>Pedir no WhatsApp</span>`;

  const shareBtn = document.createElement("button");
  shareBtn.type = "button";
  shareBtn.className = "btn-share-product";
  shareBtn.innerHTML = `${icon("share")}<span>Compartilhar esta cesta</span>`;
  shareBtn.addEventListener("click", async () => {
    const shareUrl = window.location.href;
    const shareData = {
      title: `${product.title} — Amo Você Cestas`,
      text: `${product.title} (R$ ${product.price}): ${product.tagline}`,
      url: shareUrl
    };
    if (navigator.share) {
      try {
        await navigator.share(shareData);
        return;
      } catch (err) {
        if (err && err.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      showToast("Link da cesta copiado!");
    } catch {
      showToast("Copie o endereço do navegador para compartilhar.");
    }
  });

  actionsWrap.appendChild(orderBtn);
  actionsWrap.appendChild(shareBtn);

  // Bloco compacto de logística (para tráfego direto em cesta.html)
  const logisticsStrip = document.createElement("ul");
  logisticsStrip.className = "detail-logistics-strip";
  logisticsStrip.setAttribute("aria-label", "Informações rápidas de entrega");
  logisticsStrip.innerHTML = `
    <li>${icon("mapPin")}<span>Juiz de Fora - MG • Frete por bairro</span></li>
    <li>${icon("clock")}<span>Antecedência recomendada: 24h</span></li>
    <li>${icon("gift")}<span>Cartão com sua mensagem incluso</span></li>
    <li class="detail-google-rating"><span class="review-stars" aria-hidden="true">★★★★★</span><span>${googleProfile.rating} no Google • <a href="${googleProfile.mapsUrl}" target="_blank" rel="noopener noreferrer">Ver avaliações</a></span></li>
  `;

  infoCol.appendChild(badgeRow);
  infoCol.appendChild(title);
  infoCol.appendChild(tagline);
  infoCol.appendChild(desc);
  infoCol.appendChild(priceBox);
  infoCol.appendChild(actionsWrap);
  infoCol.appendChild(logisticsStrip);

  // Itens Inclusos inline
  if (Array.isArray(product.items) && product.items.length > 0) {
    const itemsInline = document.createElement("div");
    itemsInline.className = "detail-items-inline";

    const itemsTitle = document.createElement("h2");
    itemsTitle.className = "detail-items-inline-title";
    itemsTitle.innerHTML = `${icon("gift", "ui-icon section-heading-icon")}<span>O que vem na cesta (${product.items.length} itens)</span>`;

    const itemsList = document.createElement("ul");
    itemsList.className = "detail-items-inline-list";

    product.items.forEach((item) => {
      const li = document.createElement("li");
      li.className = "detail-items-inline-item";
      li.innerHTML = `<span class="item-dot" aria-hidden="true"></span><span>${item.text}</span>`;
      itemsList.appendChild(li);
    });

    itemsInline.appendChild(itemsTitle);
    itemsInline.appendChild(itemsList);
    infoCol.appendChild(itemsInline);
  }

  heroGrid.appendChild(galleryCol);
  heroGrid.appendChild(infoCol);
  root.appendChild(heroGrid);

  // 5. Destaques
  if (Array.isArray(product.highlights) && product.highlights.length > 0) {
    const highlightsSection = document.createElement("section");
    highlightsSection.className = "detail-section";
    highlightsSection.innerHTML = `
      <div class="detail-section-header">
        <h2 class="detail-section-title">${icon("sparkles", "ui-icon section-heading-icon")}<span>Destaques Desta Cesta</span></h2>
        <p class="detail-section-subtitle">Os diferenciais e sabores marcantes que encantam:</p>
      </div>
      <div class="highlights-grid" id="highlights-grid-container"></div>
    `;
    const highlightsGrid = highlightsSection.querySelector("#highlights-grid-container");
    product.highlights.forEach((hl) => {
      const hlCard = document.createElement("div");
      hlCard.className = "highlight-card";
      hlCard.textContent = hl;
      highlightsGrid.appendChild(hlCard);
    });
    root.appendChild(highlightsSection);
  }

  // 6. Ocasiões Indicadas (agora exibidas também para cestas de Natal)
  if (Array.isArray(product.occasions) && product.occasions.length > 0) {
    const occasionsSection = document.createElement("section");
    occasionsSection.className = "detail-section";
    occasionsSection.innerHTML = `
      <div class="detail-section-header">
        <h2 class="detail-section-title">${icon("party", "ui-icon section-heading-icon")}<span>Ocasiões Indicadas</span></h2>
        <p class="detail-section-subtitle">Momentos perfeitos para surpreender com este presente:</p>
      </div>
      <div class="occasions-grid" id="occasions-grid-container"></div>
    `;
    const occasionsGrid = occasionsSection.querySelector("#occasions-grid-container");
    product.occasions.forEach((occ) => {
      const occCard = document.createElement("div");
      occCard.className = "occasion-card";
      occCard.innerHTML = `<span class="occasion-label">${occ.label}</span>`;
      occasionsGrid.appendChild(occCard);
    });
    root.appendChild(occasionsSection);
  }

  // 7. Quem Costuma Escolher (agora exibido também para cestas de Natal)
  if (Array.isArray(product.targetAudience) && product.targetAudience.length > 0) {
    const audienceSection = document.createElement("section");
    audienceSection.className = "detail-section";
    audienceSection.innerHTML = `
      <div class="detail-section-header">
        <h2 class="detail-section-title">${icon("users", "ui-icon section-heading-icon")}<span>Quem Costuma Escolher Esta Cesta?</span></h2>
        <p class="detail-section-subtitle">Perfis e motivações de quem mais se apaixona por esta opção:</p>
      </div>
      <ul class="audience-list" id="audience-list-container"></ul>
    `;
    const audienceList = audienceSection.querySelector("#audience-list-container");
    product.targetAudience.forEach((aud) => {
      const audItem = document.createElement("li");
      audItem.className = "audience-item";
      audItem.innerHTML = `<span class="audience-check" aria-hidden="true">${icon("check")}</span><span>${aud}</span>`;
      audienceList.appendChild(audItem);
    });
    root.appendChild(audienceSection);
  }

  // 8. Adicionais Selecionáveis (Mini-Montador de Pedido)
  if (availableExtras.length > 0) {
    const extrasSection = document.createElement("section");
    extrasSection.id = "detail-extras-section";
    extrasSection.className = "detail-section detail-extras-section";

    const compactClass = availableExtras.length <= 2 ? " detail-extras-compact" : "";
    extrasSection.innerHTML = `
      <div class="detail-section-header">
        <h2 class="detail-section-title">${icon("sparkles", "ui-icon section-heading-icon")}<span>Personalize com Adicionais</span></h2>
        <p class="detail-section-subtitle">Toque nos mimos que deseja incluir — o total e a mensagem do WhatsApp são atualizados na hora:</p>
      </div>
      <div class="detail-extras-grid${compactClass}" id="detail-extras-container"></div>
      <div class="detail-extras-footer">
        <p>${icon("info")} <span>Todos os itens selecionados são enviados automaticamente no resumo para nossa equipe no WhatsApp.</span></p>
      </div>
    `;

    const extrasGrid = extrasSection.querySelector("#detail-extras-container");
    availableExtras.forEach((extra) => {
      const extraCard = document.createElement("article");
      extraCard.className = "detail-extra-card";

      const media = document.createElement("div");
      media.className = "detail-extra-media";
      media.appendChild(
        createPictureElement(extra.image, {
          alt: extra.title,
          sizes: "(max-width: 768px) 90vw, 320px",
          width: 360,
          height: 240,
          loading: "lazy"
        })
      );

      const body = document.createElement("div");
      body.className = "detail-extra-body";
      body.innerHTML = `
        <div class="detail-extra-title-row">
          <h3 class="detail-extra-title">${extra.title}</h3>
          <span class="detail-extra-price">+ R$ ${extra.price}${extra.unit ? ` <small>${extra.unit}</small>` : ""}</span>
        </div>
        <p class="detail-extra-desc">${extra.description}</p>
      `;

      const toggleBtn = document.createElement("button");
      toggleBtn.type = "button";
      toggleBtn.className = "detail-extra-toggle";
      toggleBtn.setAttribute("aria-pressed", "false");
      toggleBtn.innerHTML = `${icon("plus")}<span>Incluir no pedido</span>`;
      toggleBtn.addEventListener("click", () => {
        const adding = !selectedExtraIds.has(extra.id);
        if (adding) selectedExtraIds.add(extra.id);
        else selectedExtraIds.delete(extra.id);

        extraCard.classList.toggle("is-selected", adding);
        toggleBtn.setAttribute("aria-pressed", String(adding));
        toggleBtn.innerHTML = adding
          ? `${icon("check")}<span>Incluído no pedido</span>`
          : `${icon("plus")}<span>Incluir no pedido</span>`;

        syncOrderSummary();
        showToast(adding ? `${extra.title} incluído no resumo.` : `${extra.title} removido do resumo.`);
      });

      body.appendChild(toggleBtn);
      extraCard.appendChild(media);
      extraCard.appendChild(body);
      extrasGrid.appendChild(extraCard);
    });

    root.appendChild(extrasSection);
  }

  // Sincronização reativa de preço + toggle Pix/Cartão + links WhatsApp
  const priceValueEl = priceBox.querySelector("#detail-price-value");
  const breakdownEl = priceBox.querySelector("#detail-price-breakdown");
  const pixOptionAmountEl = priceBox.querySelector("#pix-option-amount");
  const cardOptionAmountEl = priceBox.querySelector("#card-option-amount");
  const paymentRadios = Array.from(priceBox.querySelectorAll(".payment-option"));

  function syncOrderSummary() {
    const { chosenExtras, extrasSum, pixTotal, cardTotal, activeTotal } = computeTotals();
    const formattedTotal = formatPrice(activeTotal);

    if (priceValueEl) priceValueEl.textContent = `R$ ${formattedTotal}`;
    if (pixOptionAmountEl) pixOptionAmountEl.textContent = `R$ ${formatPrice(pixTotal)}`;
    if (cardOptionAmountEl) cardOptionAmountEl.textContent = `R$ ${formatPrice(cardTotal)}`;

    if (breakdownEl) {
      if (chosenExtras.length > 0) {
        breakdownEl.textContent = `Cesta (R$ ${product.price}) + ${chosenExtras.length} ${chosenExtras.length === 1 ? "adicional" : "adicionais"} (R$ ${formatPrice(extrasSum)})`;
        breakdownEl.hidden = false;
      } else {
        breakdownEl.textContent = paymentMethod === "card"
          ? "Valor com acréscimo de 6% para cartão de crédito."
          : "Valor válido para pagamento via Pix.";
        breakdownEl.hidden = false;
      }
    }

    const orderUrl = buildWhatsAppUrl(buildOrderMessage());
    orderBtn.href = orderUrl;
    if (floatingCta) floatingCta.href = orderUrl;
    if (floatingCtaLabel) {
      floatingCtaLabel.textContent = `Pedir • R$ ${formattedTotal}`;
    }

    paymentRadios.forEach((btn) => {
      const checked = btn.dataset.method === paymentMethod;
      btn.setAttribute("aria-checked", String(checked));
    });
  }

  paymentRadios.forEach((btn) => {
    btn.addEventListener("click", () => {
      const nextMethod = btn.dataset.method;
      if (nextMethod && nextMethod !== paymentMethod) {
        paymentMethod = nextMethod;
        syncOrderSummary();
      }
    });
  });
  syncOrderSummary();

  // 9. Assinatura Artesanal
  const signatureSection = document.createElement("div");
  signatureSection.className = "signature-box";
  const natalStarSvg = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.5L14.4 9.6L22.5 12L14.4 14.4L12 22.5L9.6 14.4L1.5 12L9.6 9.6Z"/></svg>`;
  const natalStarsMarkup =
    product.category === "natal"
      ? `
      <span class="signature-natal-star signature-star-tl" aria-hidden="true">${natalStarSvg}</span>
      <span class="signature-natal-star signature-star-tr" aria-hidden="true">${natalStarSvg}</span>
    `
      : "";
  signatureSection.innerHTML = `
    ${natalStarsMarkup}
    <div class="signature-logo-wrap">
      <picture>
        <source type="image/webp" srcset="img/webp/icons/logo.webp" />
        <img src="img/icons/logo.png" alt="Amo Você Cestas" class="signature-logo" width="120" height="78" loading="lazy" />
      </picture>
    </div>
    <h3 class="signature-title">Toque Artesanal Exclusivo</h3>
    <p class="signature-phrase">“${product.signaturePhrase}”</p>
  `;
  root.appendChild(signatureSection);

  // 10. "Compare também" — Outras cestas relacionadas
  const related = getRelatedProducts(product, 3);
  if (related.length > 0) {
    const relatedSection = document.createElement("section");
    relatedSection.className = "detail-section detail-related-section";
    relatedSection.innerHTML = `
      <div class="detail-section-header">
        <h2 class="detail-section-title">${icon("gift", "ui-icon section-heading-icon")}<span>Compare também</span></h2>
        <p class="detail-section-subtitle">Outras cestas que também podem encantar:</p>
      </div>
      <div class="detail-related-grid" id="detail-related-grid"></div>
    `;

    const relatedGrid = relatedSection.querySelector("#detail-related-grid");
    const fromSuffix = from === "natal" ? "&from=natal" : "";

    related.forEach((rel) => {
      const card = document.createElement("a");
      card.className = "related-card";
      card.href = `cesta.html?id=${rel.id}${fromSuffix}`;

      const media = document.createElement("div");
      media.className = "related-card-media";
      media.appendChild(
        createPictureElement(rel.images[0], {
          alt: rel.title,
          className: rel.category === "natal" ? "natal-detail-photo" : "",
          sizes: "(max-width: 768px) 90vw, 300px",
          width: 400,
          height: 533,
          loading: "lazy"
        })
      );

      const body = document.createElement("div");
      body.className = "related-card-body";
      body.innerHTML = `
        <span class="related-card-category">${rel.categoryName}</span>
        <h3 class="related-card-title">${rel.title}</h3>
        ${rel.cardMeta?.summary ? `<p class="related-card-meta">${rel.cardMeta.summary}</p>` : ""}
        <div class="related-card-footer">
          <span class="related-card-price">R$ ${rel.price}</span>
          <span class="related-card-link">Ver ${icon("arrowRight")}</span>
        </div>
      `;

      card.appendChild(media);
      card.appendChild(body);
      relatedGrid.appendChild(card);
    });

    root.appendChild(relatedSection);
  }

  // 11. CTA Flutuante Único via IntersectionObserver
  if (floatingCta) {
    const ctaObserver = new IntersectionObserver(
      (entries) => {
        const inlineVisible = entries.some((entry) => entry.isIntersecting);
        floatingCta.classList.toggle("is-hidden", inlineVisible);
      },
      { threshold: 0.1 }
    );
    ctaObserver.observe(orderBtn);
  }

  // 12. Lightbox Navegável com Focus Trap & Swipe
  if (lightbox && lightboxImg) {
    let lastFocusedElement = null;

    const getFocusableInLightbox = () =>
      Array.from(lightbox.querySelectorAll("button:not([hidden]):not([disabled])"));

    const openLightbox = () => {
      lastFocusedElement = document.activeElement;
      lightbox.classList.add("active");
      lightbox.setAttribute("aria-hidden", "false");
      document.body.style.overflow = "hidden";
      updateLightboxView();
      if (lightboxClose) lightboxClose.focus();
    };

    const closeLightbox = () => {
      lightbox.classList.remove("active");
      lightbox.setAttribute("aria-hidden", "true");
      document.body.style.overflow = "";
      if (lastFocusedElement && typeof lastFocusedElement.focus === "function") {
        lastFocusedElement.focus();
      }
      lastFocusedElement = null;
    };

    mainWrapper.addEventListener("click", openLightbox);
    if (lightboxClose) lightboxClose.addEventListener("click", closeLightbox);
    if (lightboxOverlay) lightboxOverlay.addEventListener("click", closeLightbox);
    if (lightboxPrev) lightboxPrev.addEventListener("click", () => selectPhoto(currentIndex - 1));
    if (lightboxNext) lightboxNext.addEventListener("click", () => selectPhoto(currentIndex + 1));

    if (lightboxContent && product.images.length > 1) {
      attachSwipe(lightboxContent, {
        onSwipeLeft: () => selectPhoto(currentIndex + 1),
        onSwipeRight: () => selectPhoto(currentIndex - 1)
      });
    }

    document.addEventListener("keydown", (e) => {
      if (!lightbox.classList.contains("active")) return;

      if (e.key === "Escape") {
        closeLightbox();
      } else if (e.key === "ArrowLeft" && product.images.length > 1) {
        e.preventDefault();
        selectPhoto(currentIndex - 1);
      } else if (e.key === "ArrowRight" && product.images.length > 1) {
        e.preventDefault();
        selectPhoto(currentIndex + 1);
      } else if (e.key === "Tab") {
        const focusable = getFocusableInLightbox();
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    });
  }
});
