const SUPABASE_URL = "https://xofnyiuqxniousftzfmm.supabase.co";
const SUPABASE_KEY = "sb_publishable_-ByQTFIQPUubL2UR5DrqjQ_SQvn7CoT";
const BUCKET_NAME = "produtos";

const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

const loginSection = document.getElementById("loginSection");
const panelSection = document.getElementById("panelSection");
const logoutBtn = document.getElementById("logoutBtn");
const loginForm = document.getElementById("loginForm");
const loginError = document.getElementById("loginError");

const productForm = document.getElementById("productForm");
const formTitle = document.getElementById("formTitle");
const saveProdBtn = document.getElementById("saveProdBtn");
const cancelEditBtn = document.getElementById("cancelEditBtn");
const formFeedback = document.getElementById("formFeedback");
const adminProductList = document.getElementById("adminProductList");
const totalProdsBadge = document.getElementById("totalProdsBadge");

let adminProducts = [];
let editingImageUrl = "";

function formatBRL(v) {
  return Number(v || 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

async function checkSession() {
  const { data } = await sb.auth.getSession();
  if (data.session) {
    loginSection.classList.add("hidden");
    panelSection.classList.remove("hidden");
    logoutBtn.classList.remove("hidden");
    loadAdminProducts();
  } else {
    loginSection.classList.remove("hidden");
    panelSection.classList.add("hidden");
    logoutBtn.classList.add("hidden");
  }
}

loginForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  loginError.textContent = "";
  const email = document.getElementById("loginEmail").value.trim();
  const password = document.getElementById("loginPassword").value;

  const { error } = await sb.auth.signInWithPassword({ email, password });
  if (error) {
    loginError.textContent = "E-mail ou senha inválidos.";
    return;
  }
  checkSession();
});

logoutBtn.addEventListener("click", async () => {
  await sb.auth.signOut();
  checkSession();
});

async function uploadImageIfSelected(file) {
  if (!file) return editingImageUrl || "";
  const ext = file.name.split(".").pop().toLowerCase() || "jpg";
  const fileName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

  const { error: upErr } = await sb.storage
    .from(BUCKET_NAME)
    .upload(fileName, file, { cacheControl: "3600", upsert: false });

  if (upErr) throw upErr;

  const { data } = sb.storage.from(BUCKET_NAME).getPublicUrl(fileName);
  return data.publicUrl;
}

productForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  formFeedback.textContent = "";
  saveProdBtn.disabled = true;
  saveProdBtn.textContent = "Salvando...";

  try {
    const id = document.getElementById("prodId").value;
    const file = document.getElementById("prodFoto").files[0];
    const imageUrl = await uploadImageIfSelected(file);

    const payload = {
      nome: document.getElementById("prodNome").value.trim(),
      categoria: document.getElementById("prodCategoria").value,
      genero: document.getElementById("prodGenero").value,
      preco: Number(document.getElementById("prodPreco").value),
      tamanhos: document.getElementById("prodTamanhos").value.trim() || "A consultar",
      descricao: document.getElementById("prodDescricao").value.trim(),
      imagem: imageUrl,
      ativo: document.getElementById("prodAtivo").checked,
    };

    if (id) {
      const { error } = await sb.from("produtos").update(payload).eq("id", id);
      if (error) throw error;
      formFeedback.textContent = "Produto atualizado com sucesso! Já está no catálogo.";
    } else {
      const { error } = await sb.from("produtos").insert([payload]);
      if (error) throw error;
      formFeedback.textContent = "Produto cadastrado com sucesso! Já está no catálogo.";
    }

    resetForm();
    loadAdminProducts();
  } catch (err) {
    console.error(err);
    formFeedback.textContent = "Erro ao salvar: " + (err.message || "tente novamente.");
  } finally {
    saveProdBtn.disabled = false;
    saveProdBtn.textContent = "Salvar produto";
  }
});

function resetForm() {
  productForm.reset();
  document.getElementById("prodId").value = "";
  document.getElementById("prodAtivo").checked = true;
  editingImageUrl = "";
  formTitle.textContent = "Cadastrar novo produto";
  cancelEditBtn.classList.add("hidden");
}

cancelEditBtn.addEventListener("click", resetForm);

async function loadAdminProducts() {
  const { data, error } = await sb
    .from("produtos")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    adminProductList.innerHTML = `<p class="error-msg">Erro ao listar produtos.</p>`;
    return;
  }

  adminProducts = data || [];
  totalProdsBadge.textContent = `${adminProducts.length} ${adminProducts.length === 1 ? "item" : "itens"}`;

  if (!adminProducts.length) {
    adminProductList.innerHTML = `<p class="muted">Nenhum produto cadastrado ainda. Use o formulário acima para começar.</p>`;
    return;
  }

  adminProductList.innerHTML = adminProducts
    .map(
      (p) => `
      <div class="admin-item">
        <img src="${p.imagem || "catalogo/imagens/logo.jpg"}" alt="${escapeHtml(p.nome)}" onerror="this.src='catalogo/imagens/logo.jpg'" />
        <div class="admin-item-info">
          <strong>${escapeHtml(p.nome)} ${!p.ativo ? '<span class="pill-off">Oculto</span>' : ""}</strong>
          <span>${escapeHtml(p.categoria)} • ${escapeHtml(p.genero || "Unissex")} • ${formatBRL(p.preco)}</span>
          <small class="muted">Tam: ${escapeHtml(p.tamanhos || "A consultar")}</small>
        </div>
        <div class="admin-item-actions">
          <button class="btn btn-outline btn-sm" onclick="editProduct(${p.id})">Editar</button>
          <button class="btn btn-danger btn-sm" onclick="deleteProduct(${p.id})">Excluir</button>
        </div>
      </div>
    `
    )
    .join("");
}

window.editProduct = function (id) {
  const p = adminProducts.find((item) => item.id === id);
  if (!p) return;

  document.getElementById("prodId").value = p.id;
  document.getElementById("prodNome").value = p.nome || "";
  document.getElementById("prodCategoria").value = p.categoria || "Roupinhas";
  document.getElementById("prodGenero").value = p.genero || "Unissex";
  document.getElementById("prodPreco").value = p.preco ?? 0;
  document.getElementById("prodTamanhos").value = p.tamanhos || "";
  document.getElementById("prodDescricao").value = p.descricao || "";
  document.getElementById("prodAtivo").checked = p.ativo !== false;
  editingImageUrl = p.imagem || "";

  formTitle.textContent = "Editando produto";
  cancelEditBtn.classList.remove("hidden");
  window.scrollTo({ top: 0, behavior: "smooth" });
};

window.deleteProduct = async function (id) {
  if (!confirm("Tem certeza que deseja excluir este produto?")) return;
  const { error } = await sb.from("produtos").delete().eq("id", id);
  if (error) {
    alert("Erro ao excluir produto.");
    return;
  }
  loadAdminProducts();
};

checkSession();