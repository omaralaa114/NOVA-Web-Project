const API = "/api";
let products = [];
let communityReviews = [];

async function apiRequest(path, options = {}) {
  const response = await fetch(`${API}${path}`, {
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    ...options,
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || `Request failed (${response.status}).`);
  return data;
}

function escapeHTML(value = "") {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[character]);
}

function money(value) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 2 }).format(value);
}

function getCart() {
  try { return JSON.parse(localStorage.getItem("nova-cart") || "[]"); }
  catch { return []; }
}

function saveCart(cart) {
  localStorage.setItem("nova-cart", JSON.stringify(cart));
  updateCartCount();
}

function updateCartCount() {
  const count = getCart().reduce((total, item) => total + Number(item.quantity || 0), 0);
  document.querySelectorAll(".cart-count").forEach((element) => { element.textContent = count; });
}

function showToast(message, error = false) {
  const toast = document.querySelector("#toast");
  if (!toast) return;
  toast.textContent = message;
  toast.classList.toggle("toast-error", error);
  toast.classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove("show"), 3200);
}

function setupTheme() {
  if (localStorage.getItem("nova-theme") === "dark") document.documentElement.classList.add("dark");
  updateThemeIcon();
  document.querySelectorAll(".theme-toggle").forEach((button) => button.addEventListener("click", () => {
    document.documentElement.classList.toggle("dark");
    localStorage.setItem("nova-theme", document.documentElement.classList.contains("dark") ? "dark" : "light");
    updateThemeIcon();
  }));
}

function updateThemeIcon() {
  const dark = document.documentElement.classList.contains("dark");
  document.querySelectorAll(".theme-icon").forEach((icon) => { icon.textContent = dark ? "☀" : "◐"; });
}

function setupMenu() {
  document.querySelectorAll(".menu-toggle").forEach((button) => button.addEventListener("click", () => {
    const nav = button.closest("header")?.querySelector(".main-nav");
    if (!nav) return;
    const open = nav.classList.toggle("open");
    button.setAttribute("aria-expanded", String(open));
  }));
}

function averageRating(reviews) {
  if (!reviews.length) return "New";
  const average = reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length;
  return `${average.toFixed(1)} · ${reviews.length} ${reviews.length === 1 ? "review" : "reviews"}`;
}

function productCard(product) {
  const id = escapeHTML(product._id);
  return `<article class="product-card">
    <div class="product-image"><img src="${escapeHTML(product.image)}" alt="${escapeHTML(product.name)}" loading="lazy" />
      ${product.badge ? `<span class="product-badge">${escapeHTML(product.badge)}</span>` : ""}
      <button class="product-quick-add" data-add="${id}" type="button">Add to cart</button></div>
    <div class="product-info"><div class="product-meta"><div>
      <p class="product-category">${escapeHTML(product.category)}</p><h2>${escapeHTML(product.name)}</h2>
      <p>${escapeHTML(product.designedFor)}</p></div><strong class="product-price">${money(product.price)}</strong></div>
      <div class="product-rating"><span aria-label="Community rating">★</span> ${averageRating(communityReviews.filter((review) => review.product?._id === product._id || review.product === product._id))}</div>
      <a class="arrow-link" href="product-details.html?id=${id}">View details <span aria-hidden="true">↗</span></a>
    </div></article>`;
}

function wireAddButtons(container) {
  container.querySelectorAll("[data-add]").forEach((button) => button.addEventListener("click", async () => {
    const product = products.find((item) => item._id === button.dataset.add);
    if (!product) return;
    const cart = getCart();
    const line = cart.find((item) => item.id === product._id);
    if (line) line.quantity += 1;
    else cart.push({ id: product._id, quantity: 1 });
    saveCart(cart);
    showToast(`${product.name} added to your cart.`);
  }));
}

async function loadProducts() {
  products = await apiRequest("/items");
  return products;
}

async function renderFeaturedProducts() {
  const grid = document.querySelector("#featured-products");
  if (!grid) return;
  try {
    const all = await apiRequest("/items");
    products = all;
    const featured = all.filter((product) => product.featured);
    const total = document.querySelector("#product-total");
    if (total) total.textContent = all.length;
    grid.innerHTML = featured.slice(0, 4).map((product) => `<a class="p1-category" href="product-details.html?id=${escapeHTML(product._id)}">
      <img src="${escapeHTML(product.image)}" alt="${escapeHTML(product.name)}" loading="lazy" /><span>${escapeHTML(product.name)}</span></a>`).join("");
  } catch (error) {
    grid.innerHTML = `<p class="api-message api-error">${escapeHTML(error.message)} Start the NOVA server to load featured products.</p>`;
  }
}

async function renderProducts() {
  const grid = document.querySelector("#product-grid");
  if (!grid) return;
  const category = document.querySelector("#category-filter")?.value || "";
  const search = document.querySelector("#product-search")?.value.trim() || "";
  const params = new URLSearchParams();
  if (category) params.set("category", category);
  if (search) params.set("q", search);
  grid.setAttribute("aria-busy", "true");
  try {
    communityReviews = await apiRequest("/reviews");
    const result = await apiRequest(`/items${params.size ? `?${params}` : ""}`);
    products = result;
    grid.innerHTML = result.length ? result.map(productCard).join("") : `<p class="api-message">No products match those filters.</p>`;
    document.querySelector("#product-count").textContent = `${result.length} ${result.length === 1 ? "product" : "products"} in our collection`;
    wireAddButtons(grid);
    populateCategoryFilter(result);
  } catch (error) {
    grid.innerHTML = `<p class="api-message api-error">${escapeHTML(error.message)} Start MongoDB, then run the NOVA server.</p>`;
  } finally { grid.removeAttribute("aria-busy"); }
}

function populateCategoryFilter(items) {
  const select = document.querySelector("#category-filter");
  if (!select || select.dataset.ready) return;
  const names = [...new Set(items.map((item) => item.category))].sort();
  select.insertAdjacentHTML("beforeend", names.map((name) => `<option value="${escapeHTML(name)}">${escapeHTML(name)}</option>`).join(""));
  select.dataset.ready = "true";
}

function setupProductFilters() {
  const category = document.querySelector("#category-filter");
  const search = document.querySelector("#product-search");
  category?.addEventListener("change", renderProducts);
  let timer;
  search?.addEventListener("input", () => { clearTimeout(timer); timer = setTimeout(renderProducts, 200); });
}

async function renderProductDetails() {
  const page = document.querySelector("#product-detail");
  if (!page) return;
  const id = new URLSearchParams(location.search).get("id");
  if (!id) { showToast("Choose a product from the collection.", true); location.replace("products.html"); return; }
  try {
    const product = await apiRequest(`/items/${encodeURIComponent(id)}`);
    products = [product];
    document.title = `${product.name} - NOVA`;
    document.querySelector("#detail-image").src = product.image;
    document.querySelector("#detail-image").alt = product.name;
    document.querySelector("#detail-category").textContent = product.category;
    document.querySelector("#detail-name").textContent = product.name;
    document.querySelector("#detail-price").textContent = money(product.price);
    document.querySelector("#detail-description").textContent = product.description;
    document.querySelector("#detail-designed").textContent = product.designedFor;
    document.querySelector("#detail-material").textContent = product.material;
    let quantity = 1;
    const quantityNode = document.querySelector("#quantity");
    document.querySelector("#quantity-minus").addEventListener("click", () => { quantity = Math.max(1, quantity - 1); quantityNode.textContent = quantity; });
    document.querySelector("#quantity-plus").addEventListener("click", () => { quantity += 1; quantityNode.textContent = quantity; });
    document.querySelector("#add-detail").addEventListener("click", () => {
      const cart = getCart(); const line = cart.find((item) => item.id === product._id);
      if (line) line.quantity += quantity; else cart.push({ id: product._id, quantity });
      saveCart(cart); showToast(`${product.name} added to your cart.`);
    });
    await renderProductReviews(product._id);
    setupReviewForm(product._id);
  } catch (error) {
    page.innerHTML = `<p class="api-message api-error">${escapeHTML(error.message)} The product may have been removed.</p>`;
  }
}

function formatDate(date) {
  return new Intl.DateTimeFormat("en", { dateStyle: "medium" }).format(new Date(date));
}

function reviewMarkup(review) {
  const stars = "★".repeat(review.rating) + "☆".repeat(5 - review.rating);
  return `<article class="community-review"><div class="community-review-top"><strong>${escapeHTML(review.reviewerName)}</strong><span>${stars}</span></div>
    <time datetime="${escapeHTML(review.createdAt)}">${formatDate(review.createdAt)}</time><p>${escapeHTML(review.comment)}</p></article>`;
}

async function renderProductReviews(productId) {
  const list = document.querySelector("#product-reviews");
  if (!list) return;
  try {
    const reviews = await apiRequest(`/reviews?productId=${encodeURIComponent(productId)}`);
    list.innerHTML = reviews.length ? reviews.map(reviewMarkup).join("") : `<p class="muted">No reviews yet. Be the first to share your experience.</p>`;
    const rating = document.querySelector("#detail-rating");
    if (rating) rating.textContent = averageRating(reviews);
  } catch (error) { list.innerHTML = `<p class="api-message api-error">${escapeHTML(error.message)}</p>`; }
}

function setupReviewForm(productId) {
  const form = document.querySelector("#review-form");
  if (!form) return;
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const payload = Object.fromEntries(new FormData(form));
    payload.product = productId;
    payload.rating = Number(payload.rating);
    try {
      await apiRequest("/reviews", { method: "POST", body: JSON.stringify(payload) });
      form.reset(); showToast("Thanks — your review has been added."); await renderProductReviews(productId);
    } catch (error) { showToast(error.message, true); }
  });
}

async function renderCart() {
  const container = document.querySelector("#cart-items");
  if (!container) return;
  const empty = document.querySelector("#empty-cart");
  const cart = getCart();
  try {
    const all = await apiRequest("/items");
    const byId = new Map(all.map((product) => [product._id, product]));
    const validCart = cart.filter((item) => byId.has(item.id));
    if (validCart.length !== cart.length) saveCart(validCart);
    if (!validCart.length) {
      container.innerHTML = ""; empty.hidden = false;
      document.querySelector("#checkout-button").disabled = true; updateCartTotals(0); return;
    }
    empty.hidden = true; document.querySelector("#checkout-button").disabled = false;
    container.innerHTML = validCart.map((line) => {
      const product = byId.get(line.id);
      return `<article class="cart-item"><img src="${escapeHTML(product.image)}" alt="${escapeHTML(product.name)}" /><div>
        <h3>${escapeHTML(product.name)}</h3><p>${escapeHTML(product.category)} · ${money(product.price)} each</p><div class="cart-item-controls">
        <button data-minus="${escapeHTML(product._id)}" type="button" aria-label="Decrease ${escapeHTML(product.name)} quantity">−</button><span>${line.quantity}</span>
        <button data-plus="${escapeHTML(product._id)}" type="button" aria-label="Increase ${escapeHTML(product.name)} quantity">+</button>
        <button class="remove-item" data-remove="${escapeHTML(product._id)}" type="button">Remove</button></div></div>
        <strong class="cart-item-price">${money(product.price * line.quantity)}</strong></article>`;
    }).join("");
    container.querySelectorAll("[data-plus]").forEach((button) => button.addEventListener("click", () => changeQuantity(button.dataset.plus, 1)));
    container.querySelectorAll("[data-minus]").forEach((button) => button.addEventListener("click", () => changeQuantity(button.dataset.minus, -1)));
    container.querySelectorAll("[data-remove]").forEach((button) => button.addEventListener("click", () => removeFromCart(button.dataset.remove)));
    const subtotal = validCart.reduce((sum, line) => sum + byId.get(line.id).price * line.quantity, 0);
    updateCartTotals(subtotal);
  } catch (error) { container.innerHTML = `<p class="api-message api-error">${escapeHTML(error.message)}</p>`; }
}

function changeQuantity(id, amount) {
  const cart = getCart(); const item = cart.find((line) => line.id === id);
  if (item) item.quantity = Math.max(1, item.quantity + amount);
  saveCart(cart); renderCart();
}

function removeFromCart(id) { saveCart(getCart().filter((line) => line.id !== id)); renderCart(); }

function updateCartTotals(subtotal) {
  const delivery = subtotal === 0 || subtotal >= 200 ? 0 : 12;
  document.querySelector("#cart-subtotal").textContent = money(subtotal);
  document.querySelector("#cart-delivery").textContent = delivery ? money(delivery) : "Free";
  document.querySelector("#cart-total").textContent = money(subtotal + delivery);
}

function setupCartButton() {
  document.querySelector("#checkout-button")?.addEventListener("click", () => showToast("Demo checkout only — no payment is collected."));
}

async function renderLandingReviews() {
  const grid = document.querySelector(".p1-review-grid");
  const previous = document.querySelector("[data-testimonial-prev]");
  const next = document.querySelector("[data-testimonial-next]");
  const dots = [...document.querySelectorAll(".p1-dots button")];
  if (!grid) return;
  try {
    communityReviews = await apiRequest("/reviews");
    const reviews = communityReviews.slice(0, 8);
    if (!reviews.length) {
      grid.innerHTML = `<div class="p1-empty-reviews"><div><strong>Be the first to share</strong><p>There are no customer reviews yet. Leave a review from any product detail page.</p></div><a href="products.html">Browse products <span aria-hidden="true">→</span></a></div>`;
      previous.hidden = true; next.hidden = true; document.querySelector(".p1-dots").hidden = true; return;
    }
    grid.innerHTML = reviews.map((review) => `<article class="p1-review"><div class="p1-review-avatar" aria-hidden="true">${escapeHTML(review.reviewerName.slice(0, 1).toUpperCase())}</div>
      <div><h3>${escapeHTML(review.reviewerName)}</h3><p class="p1-review-meta">NOVA community · ${escapeHTML(review.product?.name || "Product")}</p>
      <p class="p1-stars">${"★".repeat(review.rating)}${"☆".repeat(5 - review.rating)} <small>${formatDate(review.createdAt)}</small></p><p class="p1-review-text">${escapeHTML(review.comment)}</p></div><span class="p1-google">N</span></article>`).join("");
    let index = 0;
    const pageCount = Math.ceil(reviews.length / 2);
    document.querySelector(".p1-dots").innerHTML = Array.from({ length: pageCount }, (_v, i) => `<button type="button" aria-label="Show testimonial page ${i + 1}" aria-pressed="${i === 0}"></button>`).join("");
    const pageDots = [...document.querySelectorAll(".p1-dots button")];
    function showPage(nextIndex) {
      index = (nextIndex + pageCount) % pageCount;
      [...grid.children].forEach((card, i) => { card.hidden = Math.floor(i / 2) !== index; });
      pageDots.forEach((dot, i) => dot.setAttribute("aria-pressed", String(i === index)));
    }
    previous.hidden = next.hidden = pageCount < 2;
    previous.addEventListener("click", () => showPage(index - 1));
    next.addEventListener("click", () => showPage(index + 1));
    pageDots.forEach((dot, i) => dot.addEventListener("click", () => showPage(i)));
    showPage(0);
  } catch (error) { grid.innerHTML = `<p class="api-message api-error">${escapeHTML(error.message)}</p>`; }
}

async function renderManagePage() {
  const list = document.querySelector("#manage-products");
  if (!list) return;
  const form = document.querySelector("#manage-product-form");
  const reset = () => { form.reset(); document.querySelector("#editing-id").value = ""; document.querySelector("#form-title").textContent = "Add a product"; document.querySelector("#cancel-edit").hidden = true; };
  async function refresh() {
    try {
      products = await apiRequest("/items");
      const count = document.querySelector("#product-count");
      if (count) count.textContent = `${products.length} ${products.length === 1 ? "product" : "products"}`;
      list.innerHTML = products.map((product) => `<article class="manage-product"><img src="${escapeHTML(product.image)}" alt="" /><div><p class="product-category">${escapeHTML(product.category)}</p><h3>${escapeHTML(product.name)}</h3><p>${money(product.price)} · ${escapeHTML(product.badge || "No badge")}</p></div>
        <div class="manage-actions"><button class="button button-outline" data-edit="${escapeHTML(product._id)}" type="button">Edit</button><button class="button button-danger" data-delete="${escapeHTML(product._id)}" type="button">Delete</button></div></article>`).join("");
      list.querySelectorAll("[data-edit]").forEach((button) => button.addEventListener("click", () => {
        const product = products.find((item) => item._id === button.dataset.edit); if (!product) return;
        document.querySelector("#editing-id").value = product._id;
        for (const [key, value] of Object.entries(product)) { const field = form.elements.namedItem(key); if (field) field.value = value; }
        form.elements.featured.checked = product.featured; document.querySelector("#form-title").textContent = "Edit product"; document.querySelector("#cancel-edit").hidden = false; form.scrollIntoView({ behavior: "smooth", block: "center" });
      }));
      list.querySelectorAll("[data-delete]").forEach((button) => button.addEventListener("click", async () => {
        if (!window.confirm("Delete this product and its reviews?")) return;
        try { await apiRequest(`/items/${button.dataset.delete}`, { method: "DELETE" }); showToast("Product deleted."); await refresh(); }
        catch (error) { showToast(error.message, true); }
      }));
    } catch (error) { list.innerHTML = `<p class="api-message api-error">${escapeHTML(error.message)}</p>`; }
  }
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const payload = Object.fromEntries(new FormData(form));
    payload.price = Number(payload.price); payload.featured = form.elements.featured.checked;
    const id = document.querySelector("#editing-id").value;
    try {
      await apiRequest(id ? `/items/${id}` : "/items", { method: id ? "PUT" : "POST", body: JSON.stringify(payload) });
      showToast(id ? "Product updated." : "Product added."); reset(); await refresh();
    } catch (error) { showToast(error.message, true); }
  });
  document.querySelector("#cancel-edit").addEventListener("click", reset);
  await refresh();
}

setupTheme();
setupMenu();
updateCartCount();
setupProductFilters();
setupCartButton();
renderFeaturedProducts();
renderProducts();
renderProductDetails();
renderCart();
renderLandingReviews();
renderManagePage();
