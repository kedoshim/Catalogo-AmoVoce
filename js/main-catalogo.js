import { products, extras } from "../products/products-catalogo.js";
import { activeCampaign } from "./campaign.config.js";
import { icon } from "./icons.js";
import { createPictureElement, parsePrice } from "./media.js";

const RETURN_STORAGE_KEY = "amo_catalog_return";

const categories = [
  {
    id: "cat-natal",
    slug: "natal",
    icon: "tree",
    title: "Especial de Natal",
    subtitle: "Lembranças e cestas artesanais exclusivas de Natal a partir de R$ 49,90 — edição limitada.",
    className: "cat-natal"
  },
  {
    id: "cat-cafe",
    slug: "cafe-da-manha",
    icon: "coffee",
    title: "Café da Manhã e Acolhimento",
    subtitle: "Para começar o dia com calma, aconchego e sabores artesanais especiais.",
    className: "cat-cafe-da-manha"
  },
  {
    id: "cat-bem-estar",
    slug: "bem-estar",
    icon: "leaf",
    title: "Bem-Estar",
    subtitle: "Frescor, equilíbrio e opções com frutas e escolhas pensadas para o cuidado da saúde.",
    className: "cat-bem-estar"
  },
  {
    id: "cat-doces",
    slug: "doces-e-carinho",
    icon: "heart",
    title: "Doces e Carinho",
    subtitle: "Chocolates nobres, cafés e delícias que transformam momentos simples em lembranças doces.",
    className: "cat-doces-e-carinho"
  },
  {
    id: "cat-celebrar",
    slug: "celebracao",
    icon: "party",
    title: "Celebração",
    subtitle: "Uma mesa comemorativa completa e generosa para aniversários e grandes datas.",
    className: "cat-celebracao"
  },
  {
    id: "cat-infantil",
    slug: "infantil",
    icon: "star",
    title: "Infantil",
    subtitle: "Cores, surpresas e guloseimas para iluminar o sorriso e encantar os pequenos.",
    className: "cat-infantil"
  },
  {
    id: "cat-petiscos",
    slug: "happy-hour",
    icon: "beer",
    title: "Happy Hour",
    subtitle: "Petiscos selecionados, aperitivos crocantes e cerveja gelada para brindar bons momentos.",
    className: "cat-happy-hour"
  }
];

const QUICK_FILTERS = [
  { id: "all", label: "Todas" },
  { id: "ate-160", label: "Até R$ 160" },
  { id: "com-flores", label: "Com flores" },
  { id: "sem-acucar", label: "Sem açúcar" },
  { id: "aniversario", label: "Aniversário" },
  { id: "recuperacao", label: "Recuperação" },
  { id: "happy-hour", label: "Happy Hour" }
];

let activeFilter = "all";
let scrollspyObserver = null;

function matchesFilter(product, filterId) {
  if (filterId === "all") return true;
  if (filterId === "ate-160") return parsePrice(product.price) <= 160;
  return Array.isArray(product.cardMeta?.filters) && product.cardMeta.filters.includes(filterId);
}

function getAvailableProducts() {
  return products.filter(
    (p) => activeCampaign?.enabled || !activeCampaign?.seasonalProductIds?.includes(p.id)
  );
}

function saveCatalogReturnState(cardId) {
  try {
    sessionStorage.setItem(
      RETURN_STORAGE_KEY,
      JSON.stringify({
        scrollY: window.scrollY,
        cardId,
        filter: activeFilter
      })
    );
  } catch {
    // sessionStorage indisponível
  }
}

function readAndClearReturnState() {
  try {
    const raw = sessionStorage.getItem(RETURN_STORAGE_KEY);
    if (!raw) return null;
    sessionStorage.removeItem(RETURN_STORAGE_KEY);
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function scrollToCard(cardId) {
  if (!cardId) return;
  const card = document.getElementById(cardId);
  if (card) {
    card.scrollIntoView({ behavior: "smooth", block: "center" });
    card.classList.add("card-highlight-active");
    setTimeout(() => {
      card.classList.remove("card-highlight-active");
    }, 2800);
  }
}

function initCampaign(campaign) {
  if (!campaign || !campaign.enabled) return;

  const themeClass = campaign.theme ? `campaign-theme-${campaign.theme}` : "";

  // 1. Hero Pill Badge (exibido apenas quando explicitamente habilitado)
  const heroContent = document.querySelector(".hero-content");
  const heroTitle = document.querySelector(".hero-title");
  if (campaign.heroPill?.enabled && heroContent && heroTitle) {
    const heroPill = document.createElement("a");
    heroPill.className = `hero-campaign-pill${themeClass ? ` ${themeClass}` : ""}`;

    if (campaign.landingPageUrl) {
      heroPill.href = campaign.landingPageUrl;
    } else {
      const targetId = campaign.topBanner?.targetCardId || "";
      heroPill.href = `#${targetId}`;
      heroPill.addEventListener("click", (e) => {
        e.preventDefault();
        scrollToCard(targetId);
      });
    }

    const pillIcon = campaign.theme === "natal" ? icon("tree") : icon("sparkles");
    heroPill.innerHTML = `${pillIcon} <strong>Especial ${campaign.name}</strong> • ${campaign.dates || "Edição Limitada"} ${icon("arrowRight")}`;
    heroContent.insertBefore(heroPill, heroTitle);
  }

  // 2. Category Nav Highlight (sem animação pulsante infinita)
  if (campaign.categoryNavHighlight) {
    const chip = document.querySelector(`.category-nav-chip[href="#cat-${campaign.categoryNavHighlight.categorySlug}"]`);
    if (chip) {
      chip.classList.add("chip-campaign-active");
      if (themeClass) chip.classList.add(themeClass);
      const labelText = campaign.categoryNavHighlight.chipText || chip.textContent;
      const chipIcon = campaign.theme === "natal" ? icon("tree") : icon("sparkles");
      chip.innerHTML = `${chipIcon}<span>${labelText}</span>`;
    }
  }

  // 3. Top Announcement Banner
  const storageKey = `amo_campaign_dismissed_${campaign.id}`;
  let isDismissed = false;
  try {
    isDismissed = Boolean(sessionStorage.getItem(storageKey));
  } catch {
    isDismissed = false;
  }

  if (campaign.topBanner?.enabled && !isDismissed) {
    const banner = document.createElement("aside");
    banner.className = `campaign-banner${themeClass ? ` ${themeClass}` : ""}`;
    banner.setAttribute("role", "complementary");
    banner.setAttribute("aria-label", campaign.name);

    const inner = document.createElement("div");
    inner.className = "campaign-banner-inner";

    const badge = document.createElement("span");
    badge.className = "campaign-banner-badge";
    badge.textContent = campaign.topBanner.badge || "Especial";

    const text = document.createElement("span");
    text.className = "campaign-banner-text";
    text.textContent = campaign.topBanner.text;

    let cta;
    if (campaign.topBanner.ctaUrl) {
      cta = document.createElement("a");
      cta.href = campaign.topBanner.ctaUrl;
      cta.className = "campaign-banner-cta";
      cta.innerHTML = `<span>${campaign.topBanner.ctaText || "Ver Especial"}</span>${icon("arrowRight")}`;
    } else {
      cta = document.createElement("button");
      cta.type = "button";
      cta.className = "campaign-banner-cta";
      cta.innerHTML = `<span>${campaign.topBanner.ctaText || "Ver Cesta"}</span>${icon("arrowRight")}`;
      cta.addEventListener("click", () => {
        scrollToCard(campaign.topBanner.targetCardId);
      });
    }

    const updateBannerHeight = () => {
      if (!banner.classList.contains("campaign-banner-hidden")) {
        const height = banner.offsetHeight || 42;
        document.documentElement.style.setProperty("--campaign-banner-height", `${height}px`);
      }
    };

    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "campaign-banner-close";
    closeBtn.setAttribute("aria-label", "Fechar anúncio");
    closeBtn.innerHTML = icon("close");
    closeBtn.addEventListener("click", () => {
      banner.classList.add("campaign-banner-hidden");
      document.documentElement.style.setProperty("--campaign-banner-height", "0px");
      try {
        sessionStorage.setItem(storageKey, "true");
      } catch {
        // ignore
      }
      window.removeEventListener("resize", updateBannerHeight);
      setTimeout(() => banner.remove(), 350);
    });

    inner.appendChild(badge);
    inner.appendChild(text);
    inner.appendChild(cta);
    banner.appendChild(inner);
    banner.appendChild(closeBtn);

    document.body.prepend(banner);

    requestAnimationFrame(updateBannerHeight);
    window.addEventListener("resize", updateBannerHeight, { passive: true });
  }
}

function renderExtrasFromSource() {
  const extrasGrid = document.getElementById("extras-grid");
  if (!extrasGrid || !Array.isArray(extras)) return;

  extrasGrid.innerHTML = "";
  extras.forEach((extra) => {
    const card = document.createElement("article");
    card.className = "extras-container";

    const picture = createPictureElement(extra.image, {
      alt: extra.title,
      sizes: "(max-width: 768px) 90vw, 320px",
      width: 400,
      height: 400,
      loading: "lazy"
    });

    const body = document.createElement("div");
    body.className = "item-name";

    const title = document.createElement("h3");
    title.className = "title";
    title.textContent = extra.title;

    const desc = document.createElement("p");
    desc.className = "extra-desc";
    desc.textContent = extra.description;

    const price = document.createElement("p");
    price.className = "price";
    price.innerHTML = `R$ ${extra.price}${extra.unit ? ` <span class="price-unit">${extra.unit}</span>` : ""}`;

    body.appendChild(title);
    body.appendChild(desc);
    body.appendChild(price);

    card.appendChild(picture);
    card.appendChild(body);
    extrasGrid.appendChild(card);
  });
}

function initScrollspy() {
  if (scrollspyObserver) {
    scrollspyObserver.disconnect();
  }

  const chips = Array.from(document.querySelectorAll(".category-nav-chip"));
  const sections = chips
    .map((chip) => {
      const href = chip.getAttribute("href");
      return href && href.startsWith("#") ? document.querySelector(href) : null;
    })
    .filter((el) => el && getComputedStyle(el).display !== "none");

  if (sections.length === 0) return;

  const setActiveChip = (sectionId) => {
    chips.forEach((chip) => {
      const isMatch = chip.getAttribute("href") === `#${sectionId}`;
      chip.classList.toggle("is-active", isMatch);
      if (isMatch) {
        chip.setAttribute("aria-current", "location");
      } else {
        chip.removeAttribute("aria-current");
      }
    });
  };

  scrollspyObserver = new IntersectionObserver(
    (entries) => {
      const visible = entries
        .filter((e) => e.isIntersecting)
        .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
      if (visible.length > 0 && visible[0].target.id) {
        setActiveChip(visible[0].target.id);
      }
    },
    {
      rootMargin: "-25% 0px -60% 0px",
      threshold: 0
    }
  );

  sections.forEach((sec) => scrollspyObserver.observe(sec));
}

function initCategoryNavAffordance() {
  const shell = document.querySelector(".category-nav-shell");
  const nav = document.querySelector(".category-nav");
  if (!shell || !nav) return;

  const updateScrollMasks = () => {
    const maxScroll = nav.scrollWidth - nav.clientWidth;
    shell.classList.toggle("has-scroll-left", nav.scrollLeft > 8);
    shell.classList.toggle("has-scroll-right", maxScroll > 8 && nav.scrollLeft < maxScroll - 8);
  };

  updateScrollMasks();
  nav.addEventListener("scroll", updateScrollMasks, { passive: true });
  window.addEventListener("resize", updateScrollMasks, { passive: true });
  window.addEventListener("load", updateScrollMasks, { passive: true });
}

function initSmartFloatingCta() {
  const floatBtn = document.querySelector(".whatsapp-float");
  const hero = document.querySelector(".hero-section");
  const instructions = document.getElementById("instrucoes");
  if (!floatBtn || (!hero && !instructions)) return;

  const hiddenTriggers = new Set();
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          hiddenTriggers.add(entry.target);
        } else {
          hiddenTriggers.delete(entry.target);
        }
      });
      floatBtn.classList.toggle("is-hidden", hiddenTriggers.size > 0);
    },
    { threshold: 0.15 }
  );

  if (hero) observer.observe(hero);
  if (instructions) observer.observe(instructions);
}

function renderFilterBar(totalMatching, totalAvailable) {
  const filterRoot = document.getElementById("catalog-filters");
  if (!filterRoot) return;

  filterRoot.innerHTML = "";

  const inner = document.createElement("div");
  inner.className = "catalog-filters-inner";

  const label = document.createElement("span");
  label.className = "filters-label";
  label.innerHTML = `${icon("filter")}<span>Filtrar:</span>`;

  const chipsWrap = document.createElement("div");
  chipsWrap.className = "filter-chips";
  chipsWrap.setAttribute("role", "group");
  chipsWrap.setAttribute("aria-label", "Filtros rápidos de cestas");

  QUICK_FILTERS.forEach((filter) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "filter-chip";
    btn.textContent = filter.label;
    btn.setAttribute("aria-pressed", String(activeFilter === filter.id));
    btn.addEventListener("click", () => {
      if (activeFilter === filter.id) return;
      activeFilter = filter.id;
      renderVitrine();
    });
    chipsWrap.appendChild(btn);
  });

  inner.appendChild(label);
  inner.appendChild(chipsWrap);

  const statusBar = document.createElement("div");
  statusBar.className = "filter-status-bar";
  statusBar.setAttribute("aria-live", "polite");

  const statusText = document.createElement("span");
  if (activeFilter === "all") {
    statusText.textContent = `Exibindo todas as ${totalAvailable} cestas disponíveis.`;
  } else {
    statusText.textContent = `${totalMatching} ${totalMatching === 1 ? "cesta encontrada" : "cestas encontradas"} para este filtro.`;
  }
  statusBar.appendChild(statusText);

  if (activeFilter !== "all") {
    const clearBtn = document.createElement("button");
    clearBtn.type = "button";
    clearBtn.className = "filter-clear-btn";
    clearBtn.textContent = "Limpar filtro";
    clearBtn.addEventListener("click", () => {
      activeFilter = "all";
      renderVitrine();
    });
    statusBar.appendChild(clearBtn);
  }

  filterRoot.appendChild(inner);
  filterRoot.appendChild(statusBar);
}

function renderVitrine() {
  const vitrineRoot = document.getElementById("vitrine");
  if (!vitrineRoot) {
    console.error("Elemento #vitrine não encontrado");
    return;
  }

  const availableProducts = getAvailableProducts();
  const filteredProducts = availableProducts.filter((p) => matchesFilter(p, activeFilter));

  renderFilterBar(filteredProducts.length, availableProducts.length);
  vitrineRoot.innerHTML = "";

  if (filteredProducts.length === 0) {
    const empty = document.createElement("div");
    empty.className = "catalog-empty-state";
    empty.innerHTML = `
      <h2>Nenhuma cesta encontrada para este filtro</h2>
      <p>Tente outro filtro ou explore todas as opções disponíveis em nosso catálogo.</p>
    `;
    const resetBtn = document.createElement("button");
    resetBtn.type = "button";
    resetBtn.className = "btn-primary";
    resetBtn.textContent = "Ver todas as cestas";
    resetBtn.addEventListener("click", () => {
      activeFilter = "all";
      renderVitrine();
    });
    empty.appendChild(resetBtn);
    vitrineRoot.appendChild(empty);
    initScrollspy();
    return;
  }

  let visibleCategoryIndex = 0;

  categories.forEach((cat) => {
    const categoryProducts = filteredProducts.filter((p) => p.category === cat.slug);
    const navChip = document.querySelector(`.category-nav-chip[href="#${cat.id}"]`);
    if (categoryProducts.length === 0) {
      if (navChip) {
        navChip.hidden = true;
        navChip.style.display = "none";
      }
      return;
    }
    if (navChip) {
      navChip.hidden = false;
      navChip.style.display = "";
    }

    const isFirstCategory = visibleCategoryIndex === 0;
    visibleCategoryIndex += 1;

    const section = document.createElement("section");
    section.id = cat.id;
    section.className = `category-section ${cat.className}`;

    const container = document.createElement("div");
    container.className = "category-container";

    const header = document.createElement("div");
    header.className = "category-header";

    const title = document.createElement("h2");
    title.className = "category-title";
    title.innerHTML = `${icon(cat.icon, "ui-icon category-title-icon")}<span>${cat.title}</span>`;

    const subtitle = document.createElement("p");
    subtitle.className = "category-subtitle";
    subtitle.textContent = cat.subtitle;

    header.appendChild(title);
    header.appendChild(subtitle);

    if (cat.slug === "natal") {
      const natalLink = document.createElement("a");
      natalLink.className = "category-natal-link";
      natalLink.href = "natal.html";
      natalLink.innerHTML = `<span>Ver página dedicada de Natal</span>${icon("arrowRight")}`;
      header.appendChild(natalLink);
    }

    container.appendChild(header);

    const grid = document.createElement("div");
    const isSingle = categoryProducts.length === 1;
    grid.className = `baskets-grid${isSingle ? " baskets-grid-single" : ""}`;

    categoryProducts.forEach((product, idx) => {
      const card = document.createElement("article");
      card.className = `basket-card${product.category === "natal" ? " basket-card-natal" : ""}${isSingle ? " basket-card-horizontal" : ""}`;
      card.id = `card-${product.id}`;

      const detailHref = `cesta.html?id=${product.id}`;

      // Media (sem chips sobrepostos nas fotos de Natal)
      const media = document.createElement("div");
      media.className = "basket-card-media";

      if (product.category !== "natal" && (product.tag || product.secondaryTag)) {
        const badgeWrap = document.createElement("div");
        badgeWrap.className = "basket-card-badges-wrap";

        if (product.tag) {
          const badge = document.createElement("span");
          badge.className = "basket-card-badge";
          badge.textContent = product.tag;
          badgeWrap.appendChild(badge);
        }

        if (product.secondaryTag) {
          const secBadge = document.createElement("span");
          secBadge.className = "basket-card-badge basket-card-badge-secondary";
          secBadge.textContent = product.secondaryTag;
          badgeWrap.appendChild(secBadge);
        }

        media.appendChild(badgeWrap);
      }

      const mediaLink = document.createElement("a");
      mediaLink.className = "basket-card-media-link";
      mediaLink.href = detailHref;
      mediaLink.setAttribute("aria-label", `Ver detalhes de ${product.title}`);
      mediaLink.addEventListener("click", () => saveCatalogReturnState(card.id));

      const picture = createPictureElement(product.images[0], {
        alt: product.title,
        className: "basket-card-image",
        sizes: isSingle ? "(max-width: 768px) 92vw, 340px" : "(max-width: 768px) 92vw, 360px",
        width: 600,
        height: 800,
        loading: isFirstCategory && idx < 2 ? "eager" : "lazy",
        fetchPriority: isFirstCategory && idx === 0 ? "high" : ""
      });
      mediaLink.appendChild(picture);
      media.appendChild(mediaLink);

      // Body
      const body = document.createElement("div");
      body.className = "basket-card-body";

      if (product.category === "natal" && product.tag) {
        const kicker = document.createElement("span");
        kicker.className = "basket-card-natal-kicker";
        kicker.textContent = product.tag;
        body.appendChild(kicker);
      }

      const cardTitle = document.createElement("h3");
      cardTitle.className = "basket-card-title";
      cardTitle.textContent = product.title;

      // Micro-metadados objetivos para comparação rápida
      if (product.cardMeta?.summary || product.cardMeta?.serves) {
        const metaRow = document.createElement("div");
        metaRow.className = "basket-card-meta";
        if (product.cardMeta.summary) {
          const summarySpan = document.createElement("span");
          summarySpan.className = "basket-card-meta-summary";
          summarySpan.textContent = product.cardMeta.summary;
          metaRow.appendChild(summarySpan);
        }
        if (product.cardMeta.serves) {
          const servesBadge = document.createElement("span");
          servesBadge.className = "basket-card-serves";
          servesBadge.textContent = product.cardMeta.serves;
          metaRow.appendChild(servesBadge);
        }
        body.appendChild(cardTitle);
        body.appendChild(metaRow);
      } else {
        body.appendChild(cardTitle);
      }

      const tagline = document.createElement("p");
      tagline.className = "basket-card-tagline";
      tagline.textContent = `“${product.tagline}”`;

      const priceRow = document.createElement("div");
      priceRow.className = "basket-card-price-row";

      const price = document.createElement("span");
      price.className = "basket-card-price";
      price.textContent = `R$ ${product.price}`;

      const paymentNote = document.createElement("span");
      paymentNote.className = "basket-card-payment-note";
      paymentNote.textContent = "Pix à vista ou cartão de crédito*";

      priceRow.appendChild(price);
      priceRow.appendChild(paymentNote);

      const actionBtn = document.createElement("a");
      actionBtn.className = "basket-card-action";
      actionBtn.href = detailHref;
      actionBtn.innerHTML = `<span>Ver Detalhes</span>${icon("arrowRight")}`;
      actionBtn.addEventListener("click", () => saveCatalogReturnState(card.id));

      body.appendChild(tagline);
      body.appendChild(priceRow);
      body.appendChild(actionBtn);

      card.appendChild(media);
      card.appendChild(body);
      grid.appendChild(card);
    });

    container.appendChild(grid);
    section.appendChild(container);
    vitrineRoot.appendChild(section);
  });

  const disclaimer = document.createElement("p");
  disclaimer.className = "catalog-payment-disclaimer";
  disclaimer.textContent = "*Pagamento no cartão sujeito a acréscimo de 6%.";
  vitrineRoot.appendChild(disclaimer);

  initScrollspy();
}

function restoreReturnPosition() {
  const saved = readAndClearReturnState();
  const hashId = window.location.hash ? window.location.hash.slice(1) : "";
  const isCardHash = hashId.startsWith("card-");

  if (saved && saved.filter && QUICK_FILTERS.some((f) => f.id === saved.filter) && saved.filter !== activeFilter) {
    activeFilter = saved.filter;
    renderVitrine();
  }

  const targetCardId = isCardHash ? hashId : saved?.cardId;
  if (!targetCardId) return;

  requestAnimationFrame(() => {
    const card = document.getElementById(targetCardId);
    if (card) {
      card.scrollIntoView({ behavior: "auto", block: "center" });
      card.classList.add("card-returned");
      setTimeout(() => card.classList.remove("card-returned"), 2200);
    } else if (saved && typeof saved.scrollY === "number") {
      window.scrollTo({ top: saved.scrollY, behavior: "auto" });
    }
  });
}

document.addEventListener("DOMContentLoaded", function () {
  initCampaign(activeCampaign);
  renderVitrine();
  renderExtrasFromSource();
  initCategoryNavAffordance();
  initSmartFloatingCta();

  const categoryNavWrapper = document.querySelector(".category-nav-wrapper");
  const syncCategoryNavHeight = () => {
    if (!categoryNavWrapper) return;
    const height = Math.round(categoryNavWrapper.getBoundingClientRect().height);
    if (height > 0) {
      document.documentElement.style.setProperty("--category-nav-height", `${height}px`);
    }
  };
  syncCategoryNavHeight();
  window.addEventListener("resize", syncCategoryNavHeight, { passive: true });
  window.addEventListener("load", syncCategoryNavHeight, { passive: true });

  restoreReturnPosition();
});
