let WHATSAPP_NUMBER = "558981440357";
let PRODUCTS = [];

let activeCategory = "Todos";
let searchTerm = "";
let bag = [];

const catalogEl = document.getElementById("catalog");
const searchInput = document.getElementById("searchInput");
const filterBtns = document.querySelectorAll(".filter-btn");
const bagFab = document.getElementById("bagFab");
const bagCount = document.getElementById("bagCount");
const overlay = document.getElementById("overlay");
const closeBag = document.getElementById("closeBag");
const bagItemsEl = document.getElementById("bagItems");
const bagTotalEl = document.getElementById("bagTotal");
const checkoutBtn = document.getElementById("checkoutBtn");

const CATEGORY_BG = {
  Roupinhas: "linear-gradient(135deg, #fde8ec, #f9f1dc)",
  Calçados: "linear-gradient(135deg, #fdf0d5, #fae3e7)",
  Acessórios: "linear-gradient(135deg, #f7f0e2, #e9f5fe)"
};

function formatBRL(value) {
  return Number(value || 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL"
  });
}

async function loadCatalog() {
  try {
    const response = await fetch("catalogo/produtos.json", { cache: "no-store" });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);

    const rawText = await response.text();
    const cleanText = rawText.replace(/^\uFEFF/, "").trim();
    const data = JSON.parse(cleanText);

    if (data.whatsapp) WHATSAPP_NUMBER = String(data.whatsapp).replace(/\D/g, "");

    const rawItems = Array.isArray(data.itens) ? data.itens : [];
    PRODUCTS = rawItems.filter((item) => item && String(item.nome || "").trim() !== "");

    renderCatalog();
  } catch (err) {
    console.error("Erro ao carregar catálogo:", err);
    catalogEl.innerHTML =
      `<div class="empty-state">Não foi possível carregar o catálogo agora. Abra com o Live Server no VS Code.</div>`;
  }
}

function renderMedia(product) {
  const bg = CATEGORY_BG[product.categoria] || "linear-gradient(135deg, #fdf4f6, #f6eedc)";
  const imgSrc = String(product.imagem || "").trim();

  if (imgSrc) {
    return `
      <div class="card-img" style="background: ${bg}">
        <span class="cat-tag">${product.categoria || "Catálogo"}</span>
        <img
          src="${imgSrc}"
          alt="${product.nome}"
          onerror="this.replaceWith(Object.assign(document.createElement('span'), { className: 'no-photo', textContent: 'Sem foto' }))"
        />
      </div>
    `;
  }

  return `
    <div class="card-img" style="background: ${bg}">
      <span class="cat-tag">${product.categoria || "Catálogo"}</span>
      <span class="no-photo">Sem foto</span>
    </div>
  `;
}

function renderCatalog() {
  if (PRODUCTS.length === 0) {
    catalogEl.innerHTML =
      `<div class="empty-state">Em breve novos produtos por aqui. Fale conosco no WhatsApp!</div>`;
    return;
  }

  const filtered = PRODUCTS.filter((p) => {
    const matchCat = activeCategory === "Todos" || p.categoria === activeCategory;
    const nome = String(p.nome || "").toLowerCase();
    const desc = String(p.descricao || "").toLowerCase();
    const matchSearch = nome.includes(searchTerm) || desc.includes(searchTerm);
    return matchCat && matchSearch;
  });

  if (filtered.length === 0) {
    catalogEl.innerHTML = `<div class="empty-state">Nenhum produto encontrado para essa busca.</div>`;
    return;
  }

  catalogEl.innerHTML = filtered
    .map((p) => {
      const preco = Number(p.preco || 0);
      const directMsg = encodeURIComponent(
        `Olá, Pérolas Baby! Tenho interesse no produto: ${p.nome} (${formatBRL(preco)}). Está disponível?`
      );
      return `
        <article class="card">
          ${renderMedia(p)}
          <div class="card-body">
            <h3 class="card-title">${p.nome}</h3>
            <p class="card-desc">${p.descricao || ""}</p>
            <div class="card-sizes">Tamanhos: ${p.tamanhos || "A consultar"}</div>
            <div class="card-price">${formatBRL(preco)}</div>
            <div class="card-actions">
              <button class="btn-add" onclick="addToBag(${p.id})">+ Adicionar à Sacola</button>
              <a class="btn-direct" href="https://wa.me/${WHATSAPP_NUMBER}?text=${directMsg}" target="_blank" rel="noopener noreferrer">
                Pedir no WhatsApp
              </a>
            </div>
          </div>
        </article>
      `;
    })
    .join("");
}

function addToBag(id) {
  const existing = bag.find((item) => item.id === id);
  if (existing) {
    existing.qty += 1;
  } else {
    const prod = PRODUCTS.find((p) => p.id === id);
    if (prod) bag.push({ ...prod, preco: Number(prod.preco || 0), qty: 1 });
  }
  updateBagUI();
}

function changeQty(id, delta) {
  const item = bag.find((i) => i.id === id);
  if (!item) return;
  item.qty += delta;
  if (item.qty <= 0) {
    bag = bag.filter((i) => i.id !== id);
  }
  updateBagUI();
}

function updateBagUI() {
  const totalItems = bag.reduce((sum, item) => sum + item.qty, 0);
  const totalValue = bag.reduce((sum, item) => sum + item.preco * item.qty, 0);

  bagCount.textContent = totalItems;
  bagTotalEl.textContent = formatBRL(totalValue);

  if (bag.length === 0) {
    bagItemsEl.innerHTML = `<p class="bag-empty">Sua sacolinha está vazia.</p>`;
    return;
  }

  bagItemsEl.innerHTML = bag
    .map(
      (item) => `
      <div class="bag-item">
        <div class="bag-item-info">
          <strong>${item.nome}</strong>
          <span>${formatBRL(item.preco)} cada</span>
        </div>
        <div class="qty-controls">
          <button class="qty-btn" onclick="changeQty(${item.id}, -1)">-</button>
          <strong>${item.qty}</strong>
          <button class="qty-btn" onclick="changeQty(${item.id}, 1)">+</button>
        </div>
      </div>
    `
    )
    .join("");
}

filterBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    filterBtns.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    activeCategory = btn.dataset.cat;
    renderCatalog();
  });
});

searchInput.addEventListener("input", (e) => {
  searchTerm = e.target.value.trim().toLowerCase();
  renderCatalog();
});

bagFab.addEventListener("click", () => overlay.classList.add("open"));
closeBag.addEventListener("click", () => overlay.classList.remove("open"));
overlay.addEventListener("click", (e) => {
  if (e.target === overlay) overlay.classList.remove("open");
});

checkoutBtn.addEventListener("click", () => {
  if (bag.length === 0) return;
  const lines = bag.map(
    (i) => `• ${i.qty}x ${i.nome} (${formatBRL(i.preco * i.qty)})`
  );
  const total = bag.reduce((sum, i) => sum + i.preco * i.qty, 0);
  const message =
    `Olá, Pérolas Baby! Gostaria de fazer um pedido pelo catálogo:\n\n` +
    lines.join("\n") +
    `\n\n*Total estimado:* ${formatBRL(total)}`;

  const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
  window.open(url, "_blank", "noopener,noreferrer");
});

loadCatalog();
updateBagUI();