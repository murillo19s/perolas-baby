const SUPABASE_URL = "https://xofnyiuqxniousftzfmm.supabase.co";
const SUPABASE_KEY = "sb_publishable_-ByQTFIQPUubL2UR5DrqjQ_SQvn7CoT";
const WHATSAPP_NUMBER = "558981440357";
const APPS_SCRIPT_WEBAPP_URL = ""; // Opcional: cole aqui a URL /exec do Apps Script

const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

let allProducts = [];
let selectedCategoria = "Todas";
let selectedGenero = "Todos";
let searchQuery = "";
let cart = JSON.parse(localStorage.getItem("perolas_baby_cart") || "[]");

const grid = document.getElementById("catalogGrid");
const searchInput = document.getElementById("searchInput");
const cartCountEl = document.getElementById("cartCount");
const cartItemsEl = document.getElementById("cartItems");
const cartTotalEl = document.getElementById("cartTotal");
const cartDrawer = document.getElementById("cartDrawer");
const cartOverlay = document.getElementById("cartOverlay");

function formatBRL(value) {
  return Number(value || 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

async function loadCatalog() {
  try {
    const { data, error } = await sb
      .from("produtos")
      .select("*")
      .eq("ativo", true)
      .order("created_at", { ascending: false });

    if (error) throw error;
    allProducts = data || [];
    renderProducts();
  } catch (err) {
    console.error("Erro ao carregar produtos:", err);
    grid.innerHTML = `<div class="empty-state">Não foi possível carregar os produtos agora. Tente atualizar a página ou fale conosco no WhatsApp.</div>`;
  }
}

function getFilteredProducts() {
  return allProducts.filter((p) => {
    const matchCat =
      selectedCategoria === "Todas" || p.categoria === selectedCategoria;
    const matchGen =
      selectedGenero === "Todos" || (p.genero || "Unissex") === selectedGenero;
    const q = searchQuery.trim().toLowerCase();
    const matchSearch =
      !q ||
      (p.nome || "").toLowerCase().includes(q) ||
      (p.descricao || "").toLowerCase().includes(q) ||
      (p.categoria || "").toLowerCase().includes(q) ||
      (p.genero || "").toLowerCase().includes(q);
    return matchCat && matchGen && matchSearch;
  });
}

function renderProducts() {
  const items = getFilteredProducts();
  if (!items.length) {
    grid.innerHTML = `<div class="empty-state">Nenhum produto encontrado para esse filtro. Fale conosco no WhatsApp!</div>`;
    return;
  }

  grid.innerHTML = items
    .map((p) => {
      const img = p.imagem || "catalogo/imagens/fundo.jpeg";
      return `
        <article class="card">
          <div class="card-img-wrap">
            <img src="${img}" alt="${escapeHtml(p.nome)}" loading="lazy" onerror="this.src='catalogo/imagens/fundo.jpeg'" />
            <span class="tag-gender">${escapeHtml(p.genero || "Unissex")}</span>
          </div>
          <div class="card-body">
            <span class="card-cat">${escapeHtml(p.categoria)}</span>
            <h3 class="card-title">${escapeHtml(p.nome)}</h3>
            ${p.descricao ? `<p class="card-desc">${escapeHtml(p.descricao)}</p>` : ""}
            <p class="card-sizes">Tamanhos: <strong>${escapeHtml(p.tamanhos || "A consultar")}</strong></p>
            <div class="card-footer">
              <strong class="card-price">${formatBRL(p.preco)}</strong>
              <button class="btn btn-gold" onclick="addToCart(${p.id})">Adicionar</button>
            </div>
          </div>
        </article>
      `;
    })
    .join("");
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function saveCart() {
  localStorage.setItem("perolas_baby_cart", JSON.stringify(cart));
  updateCartUI();
}

window.addToCart = function (productId) {
  const product = allProducts.find((p) => p.id === productId);
  if (!product) return;

  const existing = cart.find((item) => item.id === productId);
  if (existing) {
    existing.qtd += 1;
  } else {
    cart.push({
      id: product.id,
      nome: product.nome,
      preco: Number(product.preco),
      tamanhos: product.tamanhos || "A consultar",
      imagem: product.imagem || "catalogo/imagens/fundo.jpeg",
      qtd: 1,
    });
  }
  saveCart();
  openCart();
};

window.changeQty = function (productId, delta) {
  const item = cart.find((i) => i.id === productId);
  if (!item) return;
  item.qtd += delta;
  if (item.qtd <= 0) {
    cart = cart.filter((i) => i.id !== productId);
  }
  saveCart();
};

function updateCartUI() {
  const totalQtd = cart.reduce((acc, i) => acc + i.qtd, 0);
  const totalPrice = cart.reduce((acc, i) => acc + i.preco * i.qtd, 0);

  cartCountEl.textContent = totalQtd;
  cartTotalEl.textContent = formatBRL(totalPrice);

  if (!cart.length) {
    cartItemsEl.innerHTML = `<p class="empty-cart">Sua sacolinha está vazia.</p>`;
    return;
  }

  cartItemsEl.innerHTML = cart
    .map(
      (item) => `
      <div class="cart-item">
        <img src="${item.imagem}" alt="${escapeHtml(item.nome)}" onerror="this.src='catalogo/imagens/fundo.jpeg'" />
        <div class="cart-item-info">
          <strong>${escapeHtml(item.nome)}</strong>
          <span>${formatBRL(item.preco)} • Tam: ${escapeHtml(item.tamanhos)}</span>
          <div class="qty-controls">
            <button onclick="changeQty(${item.id}, -1)">-</button>
            <span>${item.qtd}</span>
            <button onclick="changeQty(${item.id}, 1)">+</button>
          </div>
        </div>
      </div>
    `
    )
    .join("");
}

function openCart() {
  cartDrawer.classList.remove("hidden");
  cartOverlay.classList.remove("hidden");
}

function closeCart() {
  cartDrawer.classList.add("hidden");
  cartOverlay.classList.add("hidden");
}

function logToAppsScript(payload) {
  if (!APPS_SCRIPT_WEBAPP_URL) return;
  const body = JSON.stringify(payload);
  if (navigator.sendBeacon) {
    navigator.sendBeacon(APPS_SCRIPT_WEBAPP_URL, body);
    return;
  }
  fetch(APPS_SCRIPT_WEBAPP_URL, {
    method: "POST",
    mode: "no-cors",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body,
  }).catch(() => {});
}

function buildCustomBasketMessage({ baseNome, basePreco, itensEscolhidos, dedicacao }) {
  const linhasItens = (itensEscolhidos || []).map(
    (item) =>
      `  - ${item.qtd || 1}x ${item.nome} (Tam: ${item.tamanhos || "A consultar"}) - ${formatBRL(Number(item.preco || 0) * Number(item.qtd || 1))}`
  );
  const subtotalItens = (itensEscolhidos || []).reduce(
    (acc, i) => acc + Number(i.preco || 0) * Number(i.qtd || 1),
    0
  );
  const total = Number(basePreco || 0) + subtotalItens;

  const mensagem = [
    "Olá, Pérolas Baby! Quero montar uma *Cesta Personalizada*:",
    `• Base/Embalagem: ${baseNome} (${formatBRL(basePreco)})`,
    "• Itens escolhidos:",
    ...(linhasItens.length ? linhasItens : ["  - A definir com a loja"]),
    dedicacao ? `• Dedicatória: "${dedicacao}"` : null,
    `\nTotal estimado: ${formatBRL(total)}`,
  ]
    .filter(Boolean)
    .join("\n");

  return { mensagem, total };
}

window.sendBasketToWhatsApp = function (payload) {
  const { mensagem, total } = buildCustomBasketMessage(payload);
  logToAppsScript({
    tipo: "Cesta Personalizada",
    baseNome: payload.baseNome,
    basePreco: payload.basePreco,
    itensEscolhidos: payload.itensEscolhidos,
    dedicacao: payload.dedicacao,
    totalEstimado: total,
    whatsapp: WHATSAPP_NUMBER,
    mensagem,
  });

  const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(mensagem)}`;
  window.location.href = url;
};

document.getElementById("cartFloatBtn").addEventListener("click", openCart);
document.getElementById("closeCartBtn").addEventListener("click", closeCart);
cartOverlay.addEventListener("click", closeCart);

document.getElementById("sendWhatsBtn").addEventListener("click", () => {
  if (!cart.length) {
    alert("Sua sacolinha está vazia!");
    return;
  }

  const lines = cart.map(
    (i) => `• ${i.qtd}x ${i.nome} (Tam: ${i.tamanhos}) - ${formatBRL(i.preco * i.qtd)}`
  );
  const total = cart.reduce((acc, i) => acc + i.preco * i.qtd, 0);
  const msg = `Olá, Pérolas Baby! Gostaria de fazer este pedido:\n\n${lines.join(
    "\n"
  )}\n\nTotal estimado: ${formatBRL(total)}`;

  logToAppsScript({
    tipo: "Pedido Sacolinha",
    baseNome: "",
    basePreco: 0,
    itensEscolhidos: cart,
    dedicacao: "",
    totalEstimado: total,
    whatsapp: WHATSAPP_NUMBER,
    mensagem: msg,
  });

  const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`;
  window.location.href = url;
});

searchInput.addEventListener("input", (e) => {
  searchQuery = e.target.value;
  renderProducts();
});

document.querySelectorAll("#categoriaFilters .chip").forEach((btn) => {
  btn.addEventListener("click", () => {
    document
      .querySelectorAll("#categoriaFilters .chip")
      .forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    selectedCategoria = btn.dataset.categoria;
    renderProducts();
  });
});

document.querySelectorAll("#generoFilters .chip").forEach((btn) => {
  btn.addEventListener("click", () => {
    document
      .querySelectorAll("#generoFilters .chip")
      .forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    selectedGenero = btn.dataset.genero;
    renderProducts();
  });
});

/* Alternador de Tema (Sol / Lua) */
(function initThemeToggle() {
  const STORAGE_KEY = "perolas_baby_theme";
  const btn = document.getElementById("themeToggleBtn");
  const root = document.documentElement;

  function applyTheme(theme) {
    const safeTheme = theme === "dark" ? "dark" : "light";
    root.setAttribute("data-theme", safeTheme);
    localStorage.setItem(STORAGE_KEY, safeTheme);
    if (btn) {
      btn.textContent = safeTheme === "dark" ? "☀️" : "🌙";
      btn.setAttribute(
        "aria-label",
        safeTheme === "dark" ? "Ativar tema claro" : "Ativar tema escuro"
      );
    }
  }

  applyTheme(localStorage.getItem(STORAGE_KEY) || "light");

  if (btn) {
    btn.addEventListener("click", () => {
      const current = root.getAttribute("data-theme") === "dark" ? "dark" : "light";
      applyTheme(current === "dark" ? "light" : "dark");
    });
  }
})();

updateCartUI();
loadCatalog();
/* Cesta Personalizada */
(function initCustomBasket() {
  const BASES = [
    { id: "caixa-perola", nome: "Caixa Rígida Pérola", preco: 25 },
    { id: "cesta-vime", nome: "Cesta de Vime com Laço", preco: 38 },
    { id: "maleta-baby", nome: "Maleta Maternidade Luxo", preco: 52 },
  ];

  const basesEl = document.getElementById("cestaBases");
  const pickEl = document.getElementById("cestaCatalogPick");
  const totalEl = document.getElementById("cestaTotalPreview");
  const dedInput = document.getElementById("cestaDedicacao");
  const clearBtn = document.getElementById("cestaClearBtn");
  const sendBtn = document.getElementById("cestaSendWhatsBtn");

  if (!basesEl || !pickEl || !totalEl || !sendBtn) return;

  let selectedBase = BASES[0];
  let basketItems = [];

  function calcBasketTotal() {
    const itensTotal = basketItems.reduce(
      (acc, i) => acc + Number(i.preco || 0) * Number(i.qtd || 1),
      0
    );
    return Number(selectedBase?.preco || 0) + itensTotal;
  }

  function renderBasketSummary() {
    totalEl.textContent = formatBRL(calcBasketTotal());
  }

  function renderBases() {
    basesEl.innerHTML = BASES.map((base) => {
      const active = selectedBase && selectedBase.id === base.id ? "active" : "";
      return `
        <button type="button" class="cesta-base-card ${active}" data-base-id="${base.id}">
          <span class="cesta-item-info">
            <strong>${escapeHtml(base.nome)}</strong>
            <span class="muted">Base / embalagem</span>
          </span>
          <strong>${formatBRL(base.preco)}</strong>
        </button>
      `;
    }).join("");

    basesEl.querySelectorAll(".cesta-base-card").forEach((btn) => {
      btn.addEventListener("click", () => {
        const found = BASES.find((b) => b.id === btn.dataset.baseId);
        if (found) {
          selectedBase = found;
          renderBases();
          renderBasketSummary();
        }
      });
    });
  }

  function renderBasketCatalog() {
    const source = Array.isArray(allProducts) ? allProducts : [];
    if (!source.length) {
      pickEl.innerHTML = `<p class="muted">Os itens da cesta aparecerão assim que o catálogo carregar.</p>`;
      return;
    }

    pickEl.innerHTML = source
      .map((p) => {
        const inBasket = basketItems.find((i) => i.id === p.id);
        const qtd = inBasket ? inBasket.qtd : 0;
        return `
          <div class="cesta-item-card">
            <div class="cesta-item-info">
              <strong>${escapeHtml(p.nome)}</strong>
              <span class="muted">${formatBRL(p.preco)} • ${escapeHtml(p.tamanhos || "A consultar")}</span>
            </div>
            <div class="qty-controls">
              <button type="button" data-basket-delta="-1" data-id="${p.id}">-</button>
              <span>${qtd}</span>
              <button type="button" data-basket-delta="1" data-id="${p.id}">+</button>
            </div>
          </div>
        `;
      })
      .join("");

    pickEl.querySelectorAll("button[data-basket-delta]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = Number(btn.dataset.id);
        const delta = Number(btn.dataset.basketDelta);
        const prod = allProducts.find((p) => Number(p.id) === id);
        if (!prod) return;

        const existing = basketItems.find((i) => Number(i.id) === id);
        if (existing) {
          existing.qtd += delta;
          if (existing.qtd <= 0) {
            basketItems = basketItems.filter((i) => Number(i.id) !== id);
          }
        } else if (delta > 0) {
          basketItems.push({
            id: prod.id,
            nome: prod.nome,
            preco: Number(prod.preco),
            tamanhos: prod.tamanhos || "A consultar",
            qtd: 1,
          });
        }

        renderBasketCatalog();
        renderBasketSummary();
      });
    });
  }

  const originalRenderProducts = window.renderProducts;
  if (typeof originalRenderProducts === "function") {
    window.renderProducts = function () {
      originalRenderProducts();
      renderBasketCatalog();
    };
  }

  if (clearBtn) {
    clearBtn.addEventListener("click", () => {
      selectedBase = BASES[0];
      basketItems = [];
      if (dedInput) dedInput.value = "";
      renderBases();
      renderBasketCatalog();
      renderBasketSummary();
    });
  }

  sendBtn.addEventListener("click", () => {
    window.sendBasketToWhatsApp({
      baseNome: selectedBase.nome,
      basePreco: selectedBase.preco,
      itensEscolhidos: basketItems,
      dedicacao: dedInput ? dedInput.value.trim() : "",
    });
  });

  renderBases();
  renderBasketCatalog();
  renderBasketSummary();
})();