const app = document.getElementById("app"),
  CUR = "₹",
  CATS = ["Computer Hardware", "ECE Projects", "Drones", "Accessories"];
const esc = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const money = (n) => CUR + Number(n).toLocaleString("en-IN");
let cart = JSON.parse(localStorage.cart || "[]"),
  user = JSON.parse(localStorage.user || "null"),
  token = localStorage.token || "",
  filter = { cat: "", q: "" };
const saveCart = () => {
  localStorage.cart = JSON.stringify(cart);
  renderNav();
};
async function api(p, o = {}) {
  const r = await fetch("/api" + p, {
    method: o.method || "GET",
    headers: {
      "Content-Type": "application/json",
      ...(token && { Authorization: "Bearer " + token }),
    },
    body: o.body && JSON.stringify(o.body),
  });
  const d = await r.json();
  if (!r.ok) {
    if (r.status === 401 && token) logout(true);
    throw new Error(d.error || "Something went wrong");
  }
  return d;
}
function renderNav() {
  const n = cart.reduce((a, i) => a + i.qty, 0);
  document.getElementById("nav").innerHTML =
    `<a href="#/">Shop</a><a href="#/cart">🛒 Cart (${n})</a>` +
    (user
      ? `<a href="#/orders">Orders</a><span>Hi, ${esc(user.name)}</span><button class="link" onclick="logout()">Logout</button>`
      : `<a href="#/login">Login</a><a href="#/register">Register</a>`);
}
function logout(quiet) {
  token = "";
  user = null;
  localStorage.removeItem("token");
  localStorage.removeItem("user");
  renderNav();
  if (!quiet) location.hash = "#/";
}
function addToCart(p, qty = 1) {
  const i = cart.find((x) => x.id === p.id);
  if (i) i.qty = Math.min(i.qty + qty, p.stock);
  else
    cart.push({
      id: p.id,
      name: p.name,
      price: p.price,
      icon: p.icon,
      stock: p.stock,
      qty,
    });
  saveCart();
}
const stockTag = (p) =>
  p.stock > 0
    ? `<span class="ok">${p.stock > 10 ? "In stock" : "Only " + p.stock + " left"}</span>`
    : '<span class="bad">Out of stock</span>';
async function home() {
  app.innerHTML = `<div class="hero"><h1>Hardware for builders, makers & pilots</h1><p>PC components, ECE project parts, drone gear and tech accessories.</p></div>
 <div class="bar"><button class="chip ${!filter.cat ? "on" : ""}" data-c="">All</button>${CATS.map((c) => `<button class="chip ${filter.cat === c ? "on" : ""}" data-c="${c}">${c}</button>`).join("")}<input id="q" placeholder="Search products…" value="${esc(filter.q)}"></div><div class="grid" id="list">Loading…</div>`;
  app.querySelectorAll(".chip").forEach(
    (b) =>
      (b.onclick = () => {
        filter.cat = b.dataset.c;
        home();
      }),
  );
  document.getElementById("q").oninput = (e) => {
    filter.q = e.target.value;
    clearTimeout(window.t);
    window.t = setTimeout(loadList, 250);
  };
  loadList();
}
async function loadList() {
  const ps = await api(
    `/products?category=${encodeURIComponent(filter.cat)}&q=${encodeURIComponent(filter.q)}`,
  );
  document.getElementById("list").innerHTML =
    ps
      .map(
        (p) =>
          `<div class="card"><div class="ico">${p.icon}</div><span class="cat">${p.category}</span><a href="#/product/${p.id}"><b>${esc(p.name)}</b></a><span class="price">${money(p.price)}</span>${stockTag(p)}<button class="btn" data-id="${p.id}" ${p.stock ? "" : "disabled"}>Add to cart</button></div>`,
      )
      .join("") || "<p>No products found.</p>";
  document.querySelectorAll("#list .btn").forEach(
    (b) =>
      (b.onclick = () => {
        addToCart(ps.find((p) => p.id == b.dataset.id));
        b.textContent = "Added ✓";
      }),
  );
}
async function product(id) {
  const p = await api("/products/" + id);
  app.innerHTML = `<a href="#/">← Back to shop</a><div class="detail" style="margin-top:16px"><div class="ico">${p.icon}</div><div><span class="cat">${p.category}</span><h1>${esc(p.name)}</h1><p class="price">${money(p.price)}</p><p>${esc(p.description)}</p>
 <b>Specifications</b><ul class="specs">${p.specs
   .split("|")
   .map((s) => `<li>${esc(s)}</li>`)
   .join("")}</ul><p>${stockTag(p)}</p>
 <input id="qty" type="number" min="1" max="${p.stock}" value="1" style="width:80px;margin-right:8px"><button class="btn" id="add" ${p.stock ? "" : "disabled"}>Add to cart</button></div></div>`;
  document.getElementById("add").onclick = () => {
    addToCart(
      p,
      Math.max(1, parseInt(document.getElementById("qty").value) || 1),
    );
    location.hash = "#/cart";
  };
}
function cartView() {
  const total = cart.reduce((a, i) => a + i.price * i.qty, 0);
  if (!cart.length) {
    app.innerHTML =
      '<h2>Your cart is empty</h2><a href="#/">Browse products</a>';
    return;
  }
  app.innerHTML = `<h2>Shopping cart</h2><table>${cart.map((i, n) => `<tr><td>${i.icon} <a href="#/product/${i.id}">${esc(i.name)}</a></td><td>${money(i.price)}</td><td class="qty"><button class="btn alt" data-n="${n}" data-d="-1">−</button> ${i.qty} <button class="btn alt" data-n="${n}" data-d="1">+</button></td><td>${money(i.price * i.qty)}</td><td><button class="link" data-r="${n}">Remove</button></td></tr>`).join("")}</table>
 <h3 style="text-align:right">Total: ${money(total)}</h3><p style="text-align:right"><a class="btn" href="#/checkout">Proceed to checkout</a></p>`;
  app.querySelectorAll("[data-d]").forEach(
    (b) =>
      (b.onclick = () => {
        const i = cart[b.dataset.n];
        i.qty = Math.max(1, Math.min(i.stock, i.qty + +b.dataset.d));
        saveCart();
        cartView();
      }),
  );
  app.querySelectorAll("[data-r]").forEach(
    (b) =>
      (b.onclick = () => {
        cart.splice(b.dataset.r, 1);
        saveCart();
        cartView();
      }),
  );
}
function checkout() {
  if (!user) {
    location.hash = "#/login";
    return;
  }
  if (!cart.length) {
    location.hash = "#/cart";
    return;
  }
  const total = cart.reduce((a, i) => a + i.price * i.qty, 0);
  app.innerHTML = `<div class="form"><h2>Checkout</h2><p>${cart.length} item(s) · <b>${money(total)}</b></p><div id="err"></div><textarea id="addr" rows="3" placeholder="Shipping address"></textarea><button class="btn" id="place">Place order</button></div>`;
  document.getElementById("place").onclick = async () => {
    try {
      const r = await api("/orders", {
        method: "POST",
        body: {
          items: cart.map((i) => ({ id: i.id, qty: i.qty })),
          address: document.getElementById("addr").value,
        },
      });
      cart = [];
      saveCart();
      app.innerHTML = `<div class="form"><h2 class="ok">Order #${r.orderId} placed 🎉</h2><p>Thanks for shopping with HardHub.</p><a href="#/orders">View my orders</a></div>`;
    } catch (e) {
      document.getElementById("err").innerHTML =
        `<div class="msg">${esc(e.message)}</div>`;
    }
  };
}
async function orders() {
  if (!user) {
    location.hash = "#/login";
    return;
  }
  const os = await api("/orders");
  app.innerHTML =
    "<h2>My orders</h2>" +
    (os
      .map(
        (o) =>
          `<div class="order"><b>Order #${o.id}</b> · ${esc(o.created_at)} · <span class="ok">${esc(o.status)}</span><ul>${o.items.map((i) => `<li>${esc(i.name)} × ${i.qty} – ${money(i.price * i.qty)}</li>`).join("")}</ul><b>Total: ${money(o.total)}</b><br><small>Ship to: ${esc(o.address)}</small></div>`,
      )
      .join("") || "<p>No orders yet.</p>");
}
function authForm(mode) {
  const reg = mode === "register";
  app.innerHTML = `<div class="form"><h2>${reg ? "Create account" : "Login"}</h2><div id="err"></div>${reg ? '<input id="name" placeholder="Full name">' : ""}<input id="email" type="email" placeholder="Email"><input id="pw" type="password" placeholder="Password (6+ chars)"><button class="btn" id="go">${reg ? "Register" : "Login"}</button><a href="#/${reg ? "login" : "register"}">${reg ? "Have an account? Login" : "New here? Register"}</a></div>`;
  document.getElementById("go").onclick = async () => {
    try {
      const d = await api("/" + mode, {
        method: "POST",
        body: {
          name: reg ? document.getElementById("name").value : undefined,
          email: document.getElementById("email").value,
          password: document.getElementById("pw").value,
        },
      });
      token = d.token;
      user = d.user;
      localStorage.token = token;
      localStorage.user = JSON.stringify(user);
      renderNav();
      location.hash = cart.length ? "#/checkout" : "#/";
    } catch (e) {
      document.getElementById("err").innerHTML =
        `<div class="msg">${esc(e.message)}</div>`;
    }
  };
}
async function route() {
  const [, r, a] = location.hash.split("/");
  renderNav();
  window.scrollTo(0, 0);
  try {
    (
      ({
        product: () => product(a),
        cart: cartView,
        checkout,
        orders,
        login: () => authForm("login"),
        register: () => authForm("register"),
      })[r] || home
    )();
  } catch (e) {
    app.innerHTML = `<div class="msg">${esc(e.message)}</div>`;
  }
}
addEventListener("hashchange", route);
route();
