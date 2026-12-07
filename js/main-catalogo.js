import { products } from "../products/products-catalogo.js";
import { activeCampaign } from "./campaign.config.js";

const categories = [
  {
    id: "cat-natal",
    slug: "natal",
    title: "🎄 Especial de Natal",
    subtitle: "Lembranças e cestas artesanais exclusivas de Natal a partir de R$ 49,90 — edição limitada.",
    className: "cat-natal"
  },
  {
    id: "cat-cafe",
    slug: "cafe-da-manha",
    title: "☕ Café da Manhã e Acolhimento",
    subtitle: "Para começar o dia com calma, aconchego e sabores artesanais especiais.",
    className: "cat-cafe-da-manha"
  },
  {
    id: "cat-bem-estar",
    slug: "bem-estar",
    title: "🍃 Bem-Estar",
    subtitle: "Frescor, equilíbrio e opções com frutas e escolhas pensadas para o cuidado da saúde.",
    className: "cat-bem-estar"
  },
  {
    id: "cat-doces",
    slug: "doces-e-carinho",
    title: "💝 Doces e Carinho",
    subtitle: "Chocolates nobres, cafés e delícias que transformam momentos simples em lembranças doces.",
    className: "cat-doces-e-carinho"
  },
  {
    id: "cat-celebrar",
    slug: "celebracao",
    title: "🎉 Celebração",
    subtitle: "Uma mesa comemorativa completa e generosa para aniversários e grandes datas.",
    className: "cat-celebracao"
  },
  {
    id: "cat-infantil",
    slug: "infantil",
    title: "🧸 Infantil",
    subtitle: "Cores, surpresas e guloseimas para iluminar o sorriso e encantar os pequenos.",
    className: "cat-infantil"
  },
  {
    id: "cat-petiscos",
    slug: "happy-hour",
    title: "🍻 Happy Hour",
    subtitle: "Petiscos selecionados, aperitivos crocantes e cerveja gelada para brindar bons momentos.",
    className: "cat-happy-hour"
  }
];

function setImageWithFallback(img, src) {
  img.src = src;
  img.onerror = function () {
    img.onerror = null;
    if (this.src.endsWith(".jpg")) {
      this.src = this.src.replace(/\.jpg$/, ".jpeg");
    } else if (this.src.endsWith(".jpeg")) {
      this.src = this.src.replace(/\.jpeg$/, ".jpg");
    }
  };
}

function scrollToCard(cardId) {
  if (!cardId) return;
  const card = document.getElementById(cardId);
  if (card) {
    card.scrollIntoView({ behavior: "smooth", block: "center" });
    card.classList.add("card-highlight-active");
    setTimeout(() => {
      card.classList.remove("card-highlight-active");
    }, 3000);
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

    if (campaign.theme === "natal") {
      heroPill.innerHTML = `<span>🎄</span> <strong>Especial de ${campaign.name}</strong> • A partir de R$ 49,90 <span>→</span>`;
    } else {
      heroPill.innerHTML = `<span>✨</span> <strong>Especial ${campaign.name}</strong> • Edição Limitada <span>→</span>`;
    }

    heroContent.insertBefore(heroPill, heroTitle);
  }

  // 2. Category Nav Highlight
  if (campaign.categoryNavHighlight) {
    const chip = document.querySelector(`.category-nav-chip[href="#cat-${campaign.categoryNavHighlight.categorySlug}"]`);
    if (chip) {
      chip.classList.add("chip-campaign-active");
      if (themeClass) {
        chip.classList.add(themeClass);
      }
      if (campaign.categoryNavHighlight.chipText) {
        chip.textContent = campaign.categoryNavHighlight.chipText;
      }
    }
  }

  // 3. Top Announcement Banner
  const storageKey = `amo_campaign_dismissed_${campaign.id}`;
  const isDismissed = sessionStorage.getItem(storageKey);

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
      cta.innerHTML = `${campaign.topBanner.ctaText || "Ver Cesta"} <span>→</span>`;
    } else {
      cta = document.createElement("button");
      cta.type = "button";
      cta.className = "campaign-banner-cta";
      cta.innerHTML = `${campaign.topBanner.ctaText || "Ver Cesta"} <span>→</span>`;
      cta.addEventListener("click", () => {
        scrollToCard(campaign.topBanner.targetCardId);
      });
    }

    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "campaign-banner-close";
    closeBtn.setAttribute("aria-label", "Fechar anúncio");
    closeBtn.innerHTML = "&times;";
    closeBtn.addEventListener("click", () => {
      banner.classList.add("campaign-banner-hidden");
      document.documentElement.style.setProperty("--campaign-banner-height", "0px");
      sessionStorage.setItem(storageKey, "true");
      setTimeout(() => banner.remove(), 350);
    });

    inner.appendChild(badge);
    inner.appendChild(text);
    inner.appendChild(cta);
    banner.appendChild(inner);
    banner.appendChild(closeBtn);

    document.body.prepend(banner);

    const updateBannerHeight = () => {
      if (!banner.classList.contains("campaign-banner-hidden")) {
        const height = banner.offsetHeight || 42;
        document.documentElement.style.setProperty("--campaign-banner-height", `${height}px`);
      }
    };

    requestAnimationFrame(updateBannerHeight);
    window.addEventListener("resize", updateBannerHeight);
  }
}

document.addEventListener("DOMContentLoaded", function () {
  const vitrineRoot = document.getElementById("vitrine");
  if (!vitrineRoot) {
    console.error("Elemento #vitrine não encontrado");
    return;
  }

  vitrineRoot.innerHTML = "";

  categories.forEach((cat) => {
    const categoryProducts = products.filter(
      (p) => p.category === cat.slug && (activeCampaign?.enabled || !activeCampaign?.seasonalProductIds?.includes(p.id))
    );
    const navChip = document.querySelector(`.category-nav-chip[href="#${cat.id}"]`);
    if (categoryProducts.length === 0) {
      if (navChip) navChip.style.display = "none";
      return;
    }
    if (navChip) navChip.style.display = "";

    const section = document.createElement("section");
    section.id = cat.id;
    section.className = `category-section ${cat.className}`;

    const container = document.createElement("div");
    container.className = "category-container";

    const header = document.createElement("div");
    header.className = "category-header";

    const title = document.createElement("h2");
    title.className = "category-title";
    title.textContent = cat.title;

    const subtitle = document.createElement("p");
    subtitle.className = "category-subtitle";
    subtitle.textContent = cat.subtitle;

    header.appendChild(title);
    header.appendChild(subtitle);

    if (cat.slug === "natal") {
      const natalLink = document.createElement("a");
      natalLink.className = "category-natal-link";
      natalLink.href = "natal.html";
      natalLink.innerHTML = `Ver página exclusiva de Natal <span aria-hidden="true">→</span>`;
      header.appendChild(natalLink);
    }

    container.appendChild(header);

    const grid = document.createElement("div");
    grid.className = "baskets-grid";

    categoryProducts.forEach((product) => {
      const card = document.createElement("article");
      card.className = `basket-card${product.category === "natal" ? " basket-card-natal" : ""}`;
      card.id = `card-${product.id}`;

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
      mediaLink.href = `cesta.html?id=${product.id}`;
      mediaLink.setAttribute("aria-label", `Ver detalhes de ${product.title}`);

      const img = document.createElement("img");
      img.className = "basket-card-image";
      img.alt = product.title;
      img.loading = "lazy";
      setImageWithFallback(img, product.images[0]);
      mediaLink.appendChild(img);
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
      actionBtn.href = `cesta.html?id=${product.id}`;
      actionBtn.innerHTML = `Ver Detalhes <span>→</span>`;

      body.appendChild(cardTitle);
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

  // Inicializa o motor de campanhas sazonais
  initCampaign(activeCampaign);
});
