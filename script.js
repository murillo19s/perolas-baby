const SUPABASE_URL = "https://xofnyiuqxniousftzfmm.supabase.co";
const SUPABASE_KEY = "sb_publishable_-ByQTFIQPUubL2UR5DrqjQ_SQvn7CoT";
const WHATSAPP_NUMBER = "558981440357";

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
      const img = p.imagem || "catalogo/imagens/logo.jpg";
      return `
        <article class="card">
          <div class="card-img-wrap">
            <img src="${img}" alt="${escapeHtml(p.nome)}" loading="lazy" onerror="this.src='catalogo/imagens/logo.jpg'" />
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
      imagem: product.imagem || "catalogo/imagens/logo.jpg",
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
        <img src="${item.imagem}" alt="${escapeHtml(item.nome)}" onerror="this.src='catalogo/imagens/logo.jpg'" />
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

updateCartUI();
loadCatalog();