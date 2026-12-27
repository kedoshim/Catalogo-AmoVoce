import { products, extras } from "../products/products-catalogo.js";
import { icon } from "./icons.js";
import { createPictureElement, buildWhatsAppUrl } from "./media.js";

const NATAL_RETURN_KEY = "amo_natal_return";

function saveNatalReturn(cardId) {
  try {
    sessionStorage.setItem(NATAL_RETURN_KEY, cardId);
  } catch {
    // ignore
  }
}

function readAndClearNatalReturn() {
  try {
    const val = sessionStorage.getItem(NATAL_RETURN_KEY);
    if (val) sessionStorage.removeItem(NATAL_RETURN_KEY);
    return val;
  } catch {
    return null;
  }
}

function initTopbarScroll() {
  const topbar = document.getElementById("topbar");
  const mobileNav = document.querySelector(".natal-mobile-nav-wrapper");
  if (!topbar) return;

  const syncHeights = () => {
    const topbarHeight = Math.round(topbar.getBoundingClientRect().height);
    if (topbarHeight > 0) {
      document.documentElement.style.setProperty("--topbar-height", `${topbarHeight}px`);
    }
    const mobileNavHeight =
      mobileNav && getComputedStyle(mobileNav).display !== "none"
        ? Math.round(mobileNav.getBoundingClientRect().height)
        : 0;
    document.documentElement.style.setProperty("--natal-mobile-nav-height", `${mobileNavHeight}px`);
  };

  let lastScroll = window.scrollY;
  let ticking = false;
  const scrollThreshold = 30;
  const appearTopBarThreshold = 420;

  const updateTopbarState = () => {
    const currentScroll = window.scrollY;
    const scrollAmount = Math.abs(currentScroll - lastScroll);

    if (currentScroll < appearTopBarThreshold) {
      topbar.classList.remove("hidden");
      topbar.classList.add("clear");
      document.documentElement.classList.remove("topbar-is-hidden");
      lastScroll = currentScroll;
      ticking = false;
      return;
    }

    if (scrollAmount < scrollThreshold) {
      lastScroll = currentScroll;
      ticking = false;
      return;
    }

    if (currentScroll > lastScroll) {
      topbar.classList.add("hidden");
      document.documentElement.classList.add("topbar-is-hidden");
    } else {
      topbar.classList.remove("hidden");
      topbar.classList.remove("clear");
      document.documentElement.classList.remove("topbar-is-hidden");
    }
    lastScroll = currentScroll;
    ticking = false;
  };

  syncHeights();
  window.addEventListener("resize", syncHeights, { passive: true });
  window.addEventListener("load", syncHeights, { passive: true });
  window.addEventListener(
    "scroll",
    () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(updateTopbarState);
      }
    },
    { passive: true }
  );
}

function initNatalScrollspy() {
  const navLinks = Array.from(
    document.querySelectorAll('.natal-mobile-nav-chip[href^="#"], #navbar.natal-navbar a[href^="#"]')
  );
  const sectionIds = Array.from(
    new Set(navLinks.map((a) => a.getAttribute("href").slice(1)).filter(Boolean))
  );
  const sections = sectionIds.map((id) => document.getElementById(id)).filter(Boolean);
  if (sections.length === 0) return;

  const observer = new IntersectionObserver(
    (entries) => {
      const visible = entries
        .filter((e) => e.isIntersecting)
        .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
      if (visible.length === 0) return;
      const activeId = visible[0].target.id;
      navLinks.forEach((link) => {
        const isMatch = link.getAttribute("href") === `#${activeId}`;
        link.classList.toggle("is-active", isMatch);
        if (isMatch) link.setAttribute("aria-current", "location");
        else link.removeAttribute("aria-current");
      });
    },
    { rootMargin: "-25% 0px -60% 0px", threshold: 0 }
  );

  sections.forEach((sec) => observer.observe(sec));
}

function initNatalSmartFloat() {
  const floatBtn = document.querySelector(".natal-whatsapp-float");
  const hero = document.querySelector(".natal-hero");
  if (!floatBtn || !hero) return;

  const observer = new IntersectionObserver(
    (entries) => {
      const heroVisible = entries.some((e) => e.isIntersecting);
      floatBtn.classList.toggle("is-hidden", heroVisible);
    },
    { threshold: 0.15 }
  );
  observer.observe(hero);
}

function syncNatalExtrasFromSource() {
  if (!Array.isArray(extras)) return;
  const extrasById = Object.fromEntries(extras.map((e) => [e.id, e]));
  document.querySelectorAll(".natal-extra-card[data-extra-id]").forEach((card) => {
    const extra = extrasById[card.dataset.extraId];
    if (!extra) return;
    const titleEl = card.querySelector("h3.title");
    const descEl = card.querySelector(".extra-desc");
    const priceEl = card.querySelector(".price");
    if (titleEl) titleEl.textContent = extra.title;
    if (descEl) descEl.textContent = extra.description;
    if (priceEl) {
      priceEl.innerHTML = `R$ ${extra.price}${extra.unit ? ` <span class="price-unit">${extra.unit}</span>` : ""}`;
    }
  });
}

function populateTwinkleLights(containerId, count) {
  const container = document.getElementById(containerId);
  if (!container) return;

  container.innerHTML = "";
  for (let i = 0; i < count; i++) {
    const star = document.createElement("span");
    star.className = "natal-twinkle-star";

    const x = ((i * 37 + 11) % 94) + 3;
    const y = ((i * 53 + 7) % 86) + 6;
    const size = 10 + (i % 4) * 4;
    const duration = (2.8 + (i % 5) * 0.55).toFixed(2);
    const delay = ((i * 0.35) % 3.2).toFixed(2);
    const rotation = ((i * 19) % 30) - 15;

    star.style.left = `${x}%`;
    star.style.top = `${y}%`;
    star.style.width = `${size}px`;
    star.style.height = `${size}px`;
    star.style.setProperty("--twinkle-duration", `${duration}s`);
    star.style.setProperty("--twinkle-delay", `${delay}s`);
    star.style.setProperty("--star-rotate", `${rotation}deg`);

    star.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.5L14.4 9.6L22.5 12L14.4 14.4L12 22.5L9.6 14.4L1.5 12L9.6 9.6Z"/></svg>`;
    container.appendChild(star);
  }
}

function createChristmasBasketCard(product, index) {
  const isFeatured = product.id === "encanto-de-natal";
  const card = document.createElement("article");
  card.className = `natal-basket-card${isFeatured ? " natal-basket-card-featured" : ""}`;
  card.id = `card-${product.id}`;

  const detailUrl = `cesta.html?id=${product.id}&from=natal`;

  // Media (WebP responsivo, foto limpa e clicável)
  const media = document.createElement("div");
  media.className = "natal-basket-media";

  const mediaLink = document.createElement("a");
  mediaLink.className = "natal-basket-media-link";
  mediaLink.href = detailUrl;
  mediaLink.setAttribute("aria-label", `Ver detalhes de ${product.title}`);
  mediaLink.addEventListener("click", () => saveNatalReturn(card.id));

  mediaLink.appendChild(
    createPictureElement(product.images[0], {
      alt: product.title,
      className: "natal-basket-image",
      sizes: "(max-width: 768px) 92vw, 540px",
      width: 600,
      height: 800,
      loading: index < 2 ? "eager" : "lazy"
    })
  );
  media.appendChild(mediaLink);

  // Body
  const body = document.createElement("div");
  body.className = "natal-basket-body";

  if (product.tag) {
    const kicker = document.createElement("span");
    kicker.className = "natal-basket-kicker";
    kicker.textContent = product.tag;
    body.appendChild(kicker);
  }

  const title = document.createElement("h3");
  title.className = "natal-basket-title";
  title.textContent = product.title;

  const tagline = document.createElement("p");
  tagline.className = "natal-basket-tagline";
  tagline.textContent = `“${product.tagline}”`;

  // Resumo dos itens-chave
  const itemsBox = document.createElement("div");
  itemsBox.className = "natal-basket-items-box";

  const itemsLabel = document.createElement("span");
  itemsLabel.className = "natal-basket-items-label";
  itemsLabel.textContent = "O que acompanha:";

  const itemsList = document.createElement("ul");
  itemsList.className = "natal-basket-items-list";

  const previewLimit = 4;
  product.items.slice(0, previewLimit).forEach((item) => {
    const li = document.createElement("li");
    li.textContent = item.text;
    itemsList.appendChild(li);
  });

  itemsBox.appendChild(itemsLabel);
  itemsBox.appendChild(itemsList);

  if (product.items.length > previewLimit) {
    const remaining = product.items.length - previewLimit;
    const more = document.createElement("div");
    more.className = "natal-basket-items-more";
    more.innerHTML = `+ ${remaining} ${remaining === 1 ? "item" : "itens"} · <a href="${detailUrl}" class="natal-items-more-link">Ver mais</a>`;
    more.querySelector("a").addEventListener("click", () => saveNatalReturn(card.id));
    itemsBox.appendChild(more);
  }

  // Preço
  const priceRow = document.createElement("div");
  priceRow.className = "natal-basket-price-row";

  const price = document.createElement("span");
  price.className = "natal-basket-price";
  price.textContent = `R$ ${product.price}`;

  const paymentNote = document.createElement("span");
  paymentNote.className = "basket-card-payment-note";
  paymentNote.textContent = "Pix à vista ou cartão de crédito*";

  priceRow.appendChild(price);
  priceRow.appendChild(paymentNote);

  // Ações
  const actions = document.createElement("div");
  actions.className = "natal-basket-actions";

  const whatsappBtn = document.createElement("a");
  whatsappBtn.className = "natal-btn-whatsapp-card";
  whatsappBtn.href = buildWhatsAppUrl(
    `Olá! Quero saber sobre a disponibilidade da cesta de Natal ${product.title} (R$ ${product.price}).`
  );
  whatsappBtn.target = "_blank";
  whatsappBtn.rel = "noopener noreferrer";
  whatsappBtn.innerHTML = `${icon("whatsapp")}<span>Encomendar no WhatsApp</span>`;

  const detailsBtn = document.createElement("a");
  detailsBtn.className = "natal-btn-details-link";
  detailsBtn.href = detailUrl;
  detailsBtn.innerHTML = `<span>Ver detalhes e personalizar</span>${icon("arrowRight")}`;
  detailsBtn.addEventListener("click", () => saveNatalReturn(card.id));

  actions.appendChild(whatsappBtn);
  actions.appendChild(detailsBtn);

  body.appendChild(title);
  body.appendChild(tagline);
  body.appendChild(itemsBox);
  body.appendChild(priceRow);
  body.appendChild(actions);

  card.appendChild(media);
  card.appendChild(body);
  return card;
}

document.addEventListener("DOMContentLoaded", () => {
  initTopbarScroll();
  populateTwinkleLights("natal-hero-lights", 26);
  populateTwinkleLights("natal-bulk-lights", 10);
  syncNatalExtrasFromSource();

  const root = document.getElementById("natal-baskets-root") || document.getElementById("vitrine-natal");
  if (!root) {
    console.error("Container #natal-baskets-root não encontrado");
    return;
  }

  const natalProducts = products.filter((p) => p.category === "natal");
  root.innerHTML = "";

  const grid = document.createElement("div");
  grid.className = "natal-baskets-grid";

  natalProducts.forEach((product, index) => {
    grid.appendChild(createChristmasBasketCard(product, index));
  });

  const disclaimer = document.createElement("p");
  disclaimer.className = "catalog-payment-disclaimer";
  disclaimer.textContent = "*Pagamento no cartão sujeito a acréscimo de 6%.";

  root.appendChild(grid);
  root.appendChild(disclaimer);

  initNatalScrollspy();
  initNatalSmartFloat();

  // Restaurar retorno suave de cesta.html?from=natal
  const savedCardId = readAndClearNatalReturn();
  const hashId = window.location.hash ? window.location.hash.slice(1) : "";
  const targetId = hashId.startsWith("card-") ? hashId : savedCardId;
  if (targetId) {
    requestAnimationFrame(() => {
      const card = document.getElementById(targetId);
      if (card) {
        card.scrollIntoView({ behavior: "auto", block: "center" });
        card.classList.add("card-returned");
        setTimeout(() => card.classList.remove("card-returned"), 2200);
      }
    });
  }
});
