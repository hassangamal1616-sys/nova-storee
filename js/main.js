(() => {
  "use strict";

  const products = window.PRODUCTS || [];
  const CART_KEY = "nova-threads-cart";
  const PROMO_KEY = "nova-threads-promo";
  const money = value => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(value);
  const byId = id => products.find(product => product.id === String(id));

  function readCart() {
    try {
      const saved = JSON.parse(localStorage.getItem(CART_KEY) || "[]");
      if (!Array.isArray(saved)) return [];
      return saved.filter(line => byId(line.id) && Number.isInteger(line.qty) && line.qty > 0 && byId(line.id).sizes.includes(line.size) && byId(line.id).colors.includes(line.color));
    } catch (error) {
      console.error("Could not read the saved NOVA bag.", error);
      return [];
    }
  }
  function writeCart(cart) {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
    updateCount();
  }
  function updateCount() {
    const count = readCart().reduce((sum, item) => sum + item.qty, 0);
    document.querySelectorAll(".cart-count").forEach(node => { node.textContent = String(count); });
    document.querySelectorAll(".cart-link").forEach(node => node.setAttribute("aria-label", `Shopping bag, ${count} ${count === 1 ? "item" : "items"}`));
  }
  function productCard(product) {
    return `<article class="product-card"><a class="product-image" href="product.html?id=${encodeURIComponent(product.id)}" aria-label="View ${product.name}"><img src="${product.images[0]}" data-fallback="${product.images[1]}" alt="${product.name}, ${product.colors[0]}" loading="lazy">${product.tag ? `<span class="product-tag">${product.tag}</span>` : ""}<span class="quick-view">Discover ↗</span></a><div class="product-meta"><div><a href="product.html?id=${encodeURIComponent(product.id)}" class="product-name">${product.name}</a><p>${product.colors.join(" · ")}</p></div><span class="product-price">${money(product.price)}</span></div></article>`;
  }
  function renderCards(container, list) {
    if (container) container.innerHTML = list.length ? list.map(productCard).join("") : '<p class="empty-state">Nothing in this edit just yet. Try another filter.</p>';
  }
  function setupHome() {
    renderCards(document.querySelector("#featured-grid"), products.slice(0, 4));
    const arrivals = document.querySelector("#arrivals-grid");
    renderCards(arrivals, products.slice(4));
    document.querySelector(".slider-prev")?.addEventListener("click", () => arrivals?.scrollBy({ left: -arrivals.clientWidth, behavior: "smooth" }));
    document.querySelector(".slider-next")?.addEventListener("click", () => arrivals?.scrollBy({ left: arrivals.clientWidth, behavior: "smooth" }));
  }
  function setupShop() {
    const grid = document.querySelector("#shop-grid");
    if (!grid) return;
    const size = document.querySelector("#filter-size");
    const color = document.querySelector("#filter-color");
    [...new Set(products.flatMap(product => product.sizes))].sort().forEach(value => size.add(new Option(value, value)));
    [...new Set(products.flatMap(product => product.colors))].sort().forEach(value => color.add(new Option(value, value)));
    const search = document.querySelector("#shop-search");
    const sort = document.querySelector("#shop-sort");
    const category = document.querySelector("#filter-category");
    const price = document.querySelector("#filter-price");
    const update = () => {
      const query = search.value.trim().toLowerCase();
      const maxPrice = price.value === "" ? Infinity : Number(price.value);
      let filtered = products.filter(product =>
        (!query || `${product.name} ${product.category} ${product.description} ${product.colors.join(" ")}`.toLowerCase().includes(query)) &&
        (!category.value || product.category === category.value) &&
        (!size.value || product.sizes.includes(size.value)) &&
        (!color.value || product.colors.includes(color.value)) &&
        product.price <= maxPrice
      );
      if (sort.value === "price-low") filtered.sort((a, b) => a.price - b.price);
      if (sort.value === "price-high") filtered.sort((a, b) => b.price - a.price);
      if (sort.value === "name") filtered.sort((a, b) => a.name.localeCompare(b.name));
      document.querySelector("#results-count").textContent = `${filtered.length} ${filtered.length === 1 ? "piece" : "pieces"}`;
      renderCards(grid, filtered);
    };
    [search, sort, category, size, color, price].forEach(control => control.addEventListener("input", update));
    document.querySelector("#clear-filters").addEventListener("click", () => {
      search.value = ""; sort.value = "featured"; category.value = ""; size.value = ""; color.value = ""; price.value = ""; update();
    });
    update();
  }
  function setupProduct() {
    const host = document.querySelector("#product-detail");
    if (!host) return;
    const product = byId(new URLSearchParams(location.search).get("id")) || products[0];
    document.title = `${product.name} — NOVA THREADS`;
    document.querySelector("#product-breadcrumb").textContent = product.name;
    const colorOptions = product.colors.map((item, index) => `<label class="choice"><input type="radio" name="color" value="${item}" ${index === 0 ? "checked" : ""}><span>${item}</span></label>`).join("");
    const sizeOptions = product.sizes.map((item, index) => `<label class="choice size-choice"><input type="radio" name="size" value="${item}" ${index === 0 ? "checked" : ""}><span>${item}</span></label>`).join("");
    host.innerHTML = `<div class="product-detail-grid"><div class="product-gallery">${product.images.map((image, index) => `<img src="${image}" data-fallback="${product.images[1]}" alt="${product.name}, view ${index + 1}" ${index ? 'loading="lazy"' : ""}>`).join("")}</div><div class="product-buy"><p class="eyebrow">${product.category.toUpperCase()} · NOVA EDIT</p><h1>${product.name}</h1><p class="detail-price">${money(product.price)}</p><p class="detail-description">${product.description}</p><fieldset class="option-group"><legend>Color <span class="selected-color">${product.colors[0]}</span></legend><div class="choice-list">${colorOptions}</div></fieldset><fieldset class="option-group"><legend>Size <a class="text-link" href="faq.html">Size &amp; fit</a></legend><div class="choice-list">${sizeOptions}</div></fieldset><div class="add-row"><label class="qty-control">Qty <input type="number" id="product-qty" min="1" max="10" value="1" aria-label="Quantity"></label><button class="button button-dark" id="add-to-cart" type="button">Add to bag — ${money(product.price)} <span aria-hidden="true">↗</span></button></div><p class="form-feedback" id="product-feedback" aria-live="polite"></p><div class="product-accordions"><details><summary>Details &amp; materials</summary><p>${product.description} Designed for repeat wear. Check the garment care label for washing instructions.</p></details><details><summary>Shipping &amp; returns</summary><p>Order preparation usually takes 1–3 business days. Unworn items with original tags can be returned within 30 days. <a href="faq.html">Read our FAQs</a>.</p></details></div></div></div>`;
    const chosen = name => host.querySelector(`input[name="${name}"]:checked`).value;
    host.querySelectorAll('input[name="color"]').forEach(input => input.addEventListener("change", () => { host.querySelector(".selected-color").textContent = input.value; }));
    host.querySelector("#add-to-cart").addEventListener("click", () => {
      const qtyInput = host.querySelector("#product-qty");
      const qty = Number(qtyInput.value);
      const feedback = host.querySelector("#product-feedback");
      if (!Number.isInteger(qty) || qty < 1 || qty > 10) { feedback.textContent = "Choose a quantity between 1 and 10."; return; }
      const cart = readCart();
      const existing = cart.find(item => item.id === product.id && item.color === chosen("color") && item.size === chosen("size"));
      if (existing) existing.qty = Math.min(99, existing.qty + qty);
      else cart.push({ id: product.id, color: chosen("color"), size: chosen("size"), qty });
      writeCart(cart);
      feedback.textContent = `${product.name} added to your bag.`;
      host.querySelector("#add-to-cart").classList.add("is-added");
      window.setTimeout(() => host.querySelector("#add-to-cart")?.classList.remove("is-added"), 500);
    });
    renderCards(document.querySelector("#related-grid"), products.filter(item => item.id !== product.id && item.category === product.category).slice(0, 3));
  }
  function totals(cart) {
    const subtotal = cart.reduce((sum, line) => sum + byId(line.id).price * line.qty, 0);
    const promo = localStorage.getItem(PROMO_KEY) === "NOVA10" && subtotal > 0 ? subtotal * 0.1 : 0;
    return { subtotal, promo, total: subtotal - promo };
  }
  function cartSummary(cart) {
    const { subtotal, promo, total } = totals(cart);
    return `<div class="summary-lines"><p><span>Subtotal</span><strong>${money(subtotal)}</strong></p>${promo ? `<p><span>NOVA10 discount</span><strong>−${money(promo)}</strong></p>` : ""}<p class="summary-total"><span>Total</span><strong>${money(total)}</strong></p><p class="shipping-note">Shipping calculated at checkout.</p></div>`;
  }
  function setupCart() {
    const host = document.querySelector("#cart-container");
    if (!host) return;
    const cart = readCart();
    if (!cart.length) {
      host.innerHTML = `<div class="empty-cart"><p class="eyebrow">NOTHING HERE (YET)</p><h2>Your bag is taking a breather.</h2><p>There are plenty of good things waiting in the shop.</p><a class="button button-dark" href="shop.html">Explore the collection ↗</a></div>`;
      return;
    }
    host.innerHTML = `<div class="cart-layout"><div class="cart-items">${cart.map((line, index) => { const product = byId(line.id); return `<article class="cart-item"><a href="product.html?id=${encodeURIComponent(product.id)}"><img src="${product.images[0]}" data-fallback="${product.images[1]}" alt="${product.name}" loading="lazy"></a><div class="cart-item-info"><a class="product-name" href="product.html?id=${encodeURIComponent(product.id)}">${product.name}</a><p>${line.color} · Size ${line.size}</p><label>Quantity <input class="cart-qty" data-index="${index}" aria-label="Quantity for ${product.name}" type="number" min="1" max="99" value="${line.qty}"></label><button class="remove-item text-link" data-index="${index}" type="button">Remove</button></div><strong class="cart-line-total">${money(product.price * line.qty)}</strong></article>`; }).join("")}</div><aside class="cart-summary"><h2>Your total</h2><div id="cart-totals">${cartSummary(cart)}</div><form id="promo-form" class="promo-form"><label for="promo-code">Promo code</label><div><input id="promo-code" name="promo" autocomplete="off" placeholder="Enter code" value="${localStorage.getItem(PROMO_KEY) === "NOVA10" ? "NOVA10" : ""}"><button type="submit" class="button button-outline">Apply</button></div><p class="form-feedback" aria-live="polite"></p></form><a class="button button-dark button-wide" href="checkout.html">Continue to checkout ↗</a><a class="continue-link" href="shop.html">← Keep looking</a></aside></div>`;
    host.querySelectorAll(".cart-qty").forEach(input => input.addEventListener("change", () => {
      const index = Number(input.dataset.index);
      const qty = Number(input.value);
      if (!Number.isInteger(qty) || qty < 1 || qty > 99) { input.value = String(cart[index].qty); return; }
      cart[index].qty = qty;
      writeCart(cart);
      host.querySelectorAll(".cart-line-total")[index].textContent = money(byId(cart[index].id).price * qty);
      host.querySelector("#cart-totals").innerHTML = cartSummary(cart);
    }));
    host.querySelectorAll(".remove-item").forEach(button => button.addEventListener("click", () => {
      const index = Number(button.dataset.index);
      cart.splice(index, 1);
      writeCart(cart);
      localStorage.removeItem(PROMO_KEY);
      button.closest(".cart-item").remove();
      if (!cart.length) {
        host.innerHTML = `<div class="empty-cart"><p class="eyebrow">NOTHING HERE (YET)</p><h2>Your bag is taking a breather.</h2><p>There are plenty of good things waiting in the shop.</p><a class="button button-dark" href="shop.html">Explore the collection ↗</a></div>`;
        return;
      }
      host.querySelectorAll(".cart-item").forEach((item, newIndex) => {
        item.querySelector(".cart-qty").dataset.index = String(newIndex);
        item.querySelector(".remove-item").dataset.index = String(newIndex);
      });
      host.querySelector("#cart-totals").innerHTML = cartSummary(cart);
    }));
    host.querySelector("#promo-form").addEventListener("submit", event => {
      event.preventDefault();
      const feedback = host.querySelector(".promo-form .form-feedback");
      if (host.querySelector("#promo-code").value.trim().toUpperCase() !== "NOVA10") {
        localStorage.removeItem(PROMO_KEY);
        host.querySelector("#cart-totals").innerHTML = cartSummary(cart);
        feedback.textContent = "That code didn’t work. Try NOVA10.";
        return;
      }
      localStorage.setItem(PROMO_KEY, "NOVA10");
      host.querySelector("#cart-totals").innerHTML = cartSummary(cart);
      feedback.textContent = "NOVA10 applied — 10% off. Nice one.";
    });
  }
  function setupCheckout() {
    const host = document.querySelector("#checkout-container");
    if (!host) return;
    const cart = readCart();
    if (!cart.length) { host.innerHTML = '<div class="empty-cart"><h2>Your bag is empty.</h2><p>Pick out something good before checking out.</p><a class="button button-dark" href="shop.html">Explore the collection ↗</a></div>'; return; }
    host.innerHTML = `<div class="checkout-layout"><form id="checkout-form" class="checkout-form"><p class="eyebrow">DELIVERY DETAILS</p><div class="form-pair"><label>First name<input name="firstName" autocomplete="given-name" required minlength="2"></label><label>Last name<input name="lastName" autocomplete="family-name" required minlength="2"></label></div><label>Email<input type="email" name="email" autocomplete="email" required></label><label>Address<input name="address" autocomplete="street-address" required minlength="5"></label><div class="form-pair"><label>City<input name="city" autocomplete="address-level2" required></label><label>ZIP / postal code<input name="postal" autocomplete="postal-code" required minlength="3"></label></div><label>Country<select name="country" autocomplete="country-name" required><option value="">Choose country</option><option>United States</option><option>Canada</option><option>United Kingdom</option><option>Australia</option><option>Other</option></select></label><button class="button button-dark button-wide" type="submit">Place demo order · ${money(totals(cart).total)}</button><p class="checkout-disclaimer">Demo checkout only — no payment is collected.</p><p class="form-feedback" aria-live="polite"></p></form><aside class="cart-summary checkout-summary"><h2>In your bag</h2>${cart.map(line => { const product = byId(line.id); return `<p class="checkout-line"><span>${product.name} · ${line.color}, ${line.size} × ${line.qty}</span><strong>${money(product.price * line.qty)}</strong></p>`; }).join("")}${cartSummary(cart)}</aside></div>`;
    host.querySelector("#checkout-form").addEventListener("submit", event => {
      event.preventDefault();
      const form = event.currentTarget;
      if (!form.reportValidity()) return;
      const firstName = new FormData(form).get("firstName");
      const orderNumber = `NOVA-${Date.now().toString().slice(-6)}`;
      localStorage.removeItem(CART_KEY); localStorage.removeItem(PROMO_KEY); updateCount();
      host.innerHTML = `<div class="order-success"><p class="eyebrow">THAT’S A WRAP</p><h2>Thanks, ${String(firstName).replace(/[&<>"']/g, character => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[character]))}.</h2><p>Your demo order <strong>${orderNumber}</strong> is confirmed. No payment has been taken.</p><a class="button button-dark" href="shop.html">Back to the collection ↗</a></div>`;
    });
  }
  function setupForms() {
    document.querySelectorAll(".newsletter-form").forEach(form => form.addEventListener("submit", event => {
      event.preventDefault();
      if (!form.reportValidity()) return;
      form.querySelector(".form-feedback").textContent = "You’re on the list. Keep an eye on your inbox.";
      form.reset();
    }));
    const contact = document.querySelector("#contact-form");
    contact?.addEventListener("submit", event => {
      event.preventDefault();
      if (!contact.reportValidity()) return;
      contact.querySelector(".form-feedback").textContent = "Thanks for the note. We’ll be in touch within two business days.";
      contact.reset();
    });
  }
  function setupTheme() {
    const saved = localStorage.getItem("nova-threads-theme");
    if (saved === "dark") document.documentElement.dataset.theme = "dark";
    document.querySelector(".theme-toggle")?.addEventListener("click", event => {
      const dark = document.documentElement.dataset.theme !== "dark";
      document.documentElement.dataset.theme = dark ? "dark" : "light";
      localStorage.setItem("nova-threads-theme", dark ? "dark" : "light");
      event.currentTarget.setAttribute("aria-label", `Switch to ${dark ? "light" : "dark"} mode`);
    });
  }
  function setupMenu() {
    const button = document.querySelector(".menu-toggle");
    const nav = document.querySelector(".main-nav");
    button?.addEventListener("click", () => {
      const open = button.getAttribute("aria-expanded") !== "true";
      button.setAttribute("aria-expanded", String(open));
      button.setAttribute("aria-label", open ? "Close navigation menu" : "Open navigation menu");
      nav.classList.toggle("nav-open", open);
    });
  }
  function setupImages() {
    document.querySelectorAll("img[data-fallback]").forEach(image => image.addEventListener("error", () => {
      if (image.dataset.fallback && image.src !== image.dataset.fallback) image.src = image.dataset.fallback;
      else image.classList.add("image-unavailable");
    }, { once: true }));
  }
  function revealOnScroll() {
    const items = document.querySelectorAll(".product-card, .lookbook-card, .team-grid article, .timeline li");
    if (!("IntersectionObserver" in window)) { items.forEach(item => item.classList.add("is-visible")); return; }
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) { entry.target.classList.add("is-visible"); observer.unobserve(entry.target); }
    }), { threshold: 0.08 });
    items.forEach(item => observer.observe(item));
  }
  document.addEventListener("DOMContentLoaded", () => {
    updateCount(); setupTheme(); setupMenu(); setupImages(); setupHome(); setupShop(); setupProduct(); setupCart(); setupCheckout(); setupForms(); revealOnScroll();
  });
})();
