const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

const money = (amount) => `Rs. ${Number(amount).toLocaleString("en-PK")}`;

const getSaved = (key, fallback = []) => {
    try {
        return JSON.parse(localStorage.getItem(key)) ?? fallback;
    } catch {
        return fallback;
    }
};

let cart = getSaved("novaCart");
let wishlist = getSaved("novaWishlist");
let activeFilter = "All";
let searchTerm = "";
let authMode = "login";
let toastTimer;

function saveState() {
    localStorage.setItem("novaCart", JSON.stringify(cart));
    localStorage.setItem("novaWishlist", JSON.stringify(wishlist));
}

function showToast(message) {
    const toast = $("#toast");

    toast.textContent = message;
    toast.classList.add("show");

    clearTimeout(toastTimer);

    toastTimer = setTimeout(() => {
        toast.classList.remove("show");
    }, 2300);
}

function productById(id) {
    return products.find(p => p.id === Number(id));
}

function updateCounts() {
    $("#cartCount").textContent = cart.reduce((sum, item) => sum + item.qty, 0);
    $("#wishlistCount").textContent = wishlist.length;

    $("#drawerCartCount").textContent = `(${cart.reduce((sum, item) => sum + item.qty, 0)})`;
    $("#drawerWishCount").textContent = `(${wishlist.length})`;
}

function renderProducts() {
    let list = products.filter(p =>
        (activeFilter === "All" || p.category === activeFilter) &&
        (`${p.name} ${p.category}`).toLowerCase().includes(searchTerm)
    );

    const sort = $("#sortSelect").value;

    if (sort === "low") {
        list.sort((a, b) => a.price - b.price);
    }

    if (sort === "high") {
        list.sort((a, b) => b.price - a.price);
    }

    if (sort === "rating") {
        list.sort((a, b) => b.rating - a.rating);
    }

    $("#productGrid").innerHTML = list.map(p => `
        <article class="product-card">
            <div class="product-image-wrap">
                <img class="product-image" src="${p.image}" alt="${p.name}" loading="lazy">

                <span class="product-badge">${p.badge}</span>

                <button class="wish-btn ${wishlist.includes(p.id) ? "active" : ""}" data-wish="${p.id}" aria-label="Add ${p.name} to wishlist">
                    ${wishlist.includes(p.id) ? "♥" : "♡"}
                </button>

                <button class="quick-add" data-add="${p.id}">
                    ＋ Add to cart
                </button>
            </div>

            <div class="product-info">
                <span class="product-category">
                    ${p.category === "Home" ? "Home & Living" : p.category}
                </span>

                <h3 class="product-title">${p.name}</h3>

                <div class="product-meta">
                    <span class="product-price">
                        ${money(p.price)}
                        ${p.oldPrice ? `<span class="old-price">${money(p.oldPrice)}</span>` : ""}
                    </span>

                    <span class="product-rating">★ ${p.rating}</span>
                </div>
            </div>
        </article>
    `).join("");

    $("#emptyState").hidden = list.length !== 0;
    $("#productGrid").hidden = list.length === 0;
}

function addToCart(id) {
    const item = cart.find(i => i.id === Number(id));

    if (item) {
        item.qty++;
    } else {
        cart.push({
            id: Number(id),
            qty: 1
        });
    }

    saveState();
    renderCart();
    updateCounts();
    showToast("Added to your cart ♡");
}

function toggleWishlist(id) {
    id = Number(id);

    if (wishlist.includes(id)) {
        wishlist = wishlist.filter(x => x !== id);
    } else {
        wishlist.push(id);
    }

    saveState();
    renderProducts();
    renderWishlist();
    updateCounts();

    showToast(
        wishlist.includes(id)
            ? "Saved to your wishlist"
            : "Removed from wishlist"
    );
}

function changeQty(id, delta) {
    const item = cart.find(i => i.id === Number(id));

    if (!item) return;

    item.qty += delta;

    if (item.qty <= 0) {
        cart = cart.filter(i => i.id !== Number(id));
    }

    saveState();
    renderCart();
    updateCounts();
}

function cartTotal() {
    return cart.reduce(
        (sum, item) => sum + productById(item.id).price * item.qty,
        0
    );
}

function renderCart() {
    const el = $("#cartItems");

    if (!cart.length) {
        el.innerHTML = `
            <div class="drawer-empty">
                <b>Your bag is taking a little nap.</b>
                Find something lovely to add to it.
            </div>
        `;

        $("#cartFooter").hidden = true;
    } else {
        el.innerHTML = cart.map(item => {
            const p = productById(item.id);

            return `
                <div class="drawer-item">
                    <img src="${p.image}" alt="${p.name}">

                    <div>
                        <h4>${p.name}</h4>
                        <p>${p.category}</p>

                        <div class="item-price">
                            ${money(p.price)}
                        </div>

                        <div class="qty-control">
                            <button data-qty="${p.id}" data-delta="-1" aria-label="Decrease quantity">
                                −
                            </button>

                            <span>${item.qty}</span>

                            <button data-qty="${p.id}" data-delta="1" aria-label="Increase quantity">
                                +
                            </button>
                        </div>
                    </div>

                    <button class="remove-item" data-remove="${p.id}" aria-label="Remove ${p.name}">
                        ×
                    </button>
                </div>
            `;
        }).join("");

        $("#cartFooter").hidden = false;
        $("#cartSubtotal").textContent = money(cartTotal());
    }
}

function renderWishlist() {
    const el = $("#wishlistItems");

    if (!wishlist.length) {
        el.innerHTML = `
            <div class="drawer-empty">
                <b>No saved finds just yet.</b>
                Tap the heart on anything you love.
            </div>
        `;

        return;
    }

    el.innerHTML = wishlist.map(id => {
        const p = productById(id);

        return `
            <div class="drawer-item">
                <img src="${p.image}" alt="${p.name}">

                <div>
                    <h4>${p.name}</h4>
                    <p>${p.category}</p>

                    <div class="item-price">
                        ${money(p.price)}
                    </div>

                    <button class="wish-add" data-add="${p.id}">
                        Add to cart
                    </button>
                </div>

                <button class="remove-item" data-wish="${p.id}" aria-label="Remove from wishlist">
                    ×
                </button>
            </div>
        `;
    }).join("");
}

function openDrawer(id) {
    closeAll();

    $("#overlay").classList.add("show");
    $(id).classList.add("open");

    document.body.style.overflow = "hidden";
}

function closeAll() {
    $$(".side-drawer, .modal").forEach(el => {
        el.classList.remove("open", "show");
    });

    $("#overlay").classList.remove("show");
    document.body.style.overflow = "";
}

function openModal(id) {
    closeAll();

    $("#overlay").classList.add("show");
    $(id).classList.add("show");

    document.body.style.overflow = "hidden";
}

function setFilter(filter) {
    activeFilter = filter;

    $$(".filter-pill").forEach(b => {
        b.classList.toggle("active", b.dataset.filter === filter);
    });

    renderProducts();
}

function setAuthMode(mode) {
    authMode = mode;

    $$(".auth-tab").forEach(b => {
        b.classList.toggle("active", b.dataset.auth === mode);
    });

    $("#nameLabel").hidden = mode !== "signup";
    $("#authName").hidden = mode !== "signup";
    $("#authName").required = mode === "signup";

    $("#authSubmit").innerHTML =
        (mode === "login" ? "Login" : "Create account") + " <span>→</span>";

    $("#authMessage").textContent = "";
}

document.addEventListener("click", e => {
    const add = e.target.closest("[data-add]");

    if (add) {
        addToCart(add.dataset.add);
        return;
    }

    const wish = e.target.closest("[data-wish]");

    if (wish) {
        toggleWishlist(wish.dataset.wish);
        return;
    }

    const qty = e.target.closest("[data-qty]");

    if (qty) {
        changeQty(qty.dataset.qty, Number(qty.dataset.delta));
        return;
    }

    const remove = e.target.closest("[data-remove]");

    if (remove) {
        cart = cart.filter(i => i.id !== Number(remove.dataset.remove));

        saveState();
        renderCart();
        updateCounts();
        showToast("Item removed");

        return;
    }

    if (e.target.closest("[data-close]")) {
        closeAll();
        return;
    }

    const category = e.target.closest("[data-category]");

    if (category) {
        setFilter(category.dataset.category);
        $("#shop").scrollIntoView({ behavior: "smooth" });
    }
});

$("#cartOpen").addEventListener("click", () => {
    renderCart();
    openDrawer("#cartDrawer");
});

$("#wishlistOpen").addEventListener("click", () => {
    renderWishlist();
    openDrawer("#wishlistDrawer");
});

$("#overlay").addEventListener("click", closeAll);

$("#accountOpen").addEventListener("click", () => {
    openModal("#accountModal");
});

$("#checkoutBtn").addEventListener("click", () => {
    if (!cart.length) return;

    $("#checkoutTotal").textContent = money(cartTotal());
    openModal("#checkoutModal");
});

$("#checkoutForm").addEventListener("submit", e => {
    e.preventDefault();

    const order = {
        id: "NC" + Date.now().toString().slice(-8),
        name: $("#customerName").value.trim(),
        phone: $("#customerPhone").value.trim(),
        address: $("#customerAddress").value.trim(),
        city: $("#customerCity").value.trim(),
        items: cart,
        total: cartTotal(),
        date: new Date().toLocaleString()
    };

    const orders = getSaved("novaOrders");

    orders.push(order);

    localStorage.setItem("novaOrders", JSON.stringify(orders));

    cart = [];

    saveState();
    renderCart();
    updateCounts();

    $("#checkoutMessage").textContent =
        `Thank you! Your demo order ${order.id} has been placed.`;

    $("#checkoutForm").reset();

    showToast("Your order has been placed!");

    setTimeout(() => {
        closeAll();
        $("#checkoutMessage").textContent = "";
    }, 2600);
});

$("#authForm").addEventListener("submit", e => {
    e.preventDefault();

    const email = $("#authEmail").value.trim().toLowerCase();
    const password = $("#authPassword").value;

    const users = getSaved("novaUsers", []);

    if (authMode === "signup") {
        if (users.some(u => u.email === email)) {
            $("#authMessage").textContent =
                "An account with this email already exists.";

            return;
        }

        users.push({
            name: $("#authName").value.trim(),
            email,
            password
        });

        localStorage.setItem("novaUsers", JSON.stringify(users));

        $("#authMessage").textContent =
            "Account created! You can now log in.";

        setAuthMode("login");
        $("#authEmail").value = email;
    } else {
        const user = users.find(
            u => u.email === email && u.password === password
        );

        if (!user) {
            $("#authMessage").textContent =
                "Email or password is incorrect. Create a demo account first.";

            return;
        }

        localStorage.setItem(
            "novaCurrentUser",
            JSON.stringify({
                name: user.name,
                email: user.email
            })
        );

        $("#authMessage").textContent = `Welcome back, ${user.name}!`;

        showToast(`Welcome back, ${user.name} ♡`);

        setTimeout(closeAll, 1200);
    }
});

$$(".auth-tab").forEach(b => {
    b.addEventListener("click", () => {
        setAuthMode(b.dataset.auth);
    });
});

$("#filterPills").addEventListener("click", e => {
    const b = e.target.closest("[data-filter]");

    if (b) {
        setFilter(b.dataset.filter);
    }
});

$("#sortSelect").addEventListener("change", renderProducts);

$("#viewAll").addEventListener("click", () => {
    setFilter("All");
});

$("#clearFilters").addEventListener("click", () => {
    searchTerm = "";
    $("#searchInput").value = "";

    setFilter("All");
});

$("#searchOpen").addEventListener("click", () => {
    $("#searchBar").classList.toggle("show");

    if ($("#searchBar").classList.contains("show")) {
        $("#searchInput").focus();
    }
});

$("#searchClose").addEventListener("click", () => {
    $("#searchBar").classList.remove("show");

    $("#searchInput").value = "";
    searchTerm = "";

    renderProducts();
});

$("#searchInput").addEventListener("input", e => {
    searchTerm = e.target.value.toLowerCase().trim();

    renderProducts();

    if (searchTerm) {
        $("#shop").scrollIntoView({ behavior: "smooth" });
    }
});

$("#menuToggle").addEventListener("click", () => {
    const nav = $("#mainNav");
    const isOpen = nav.classList.toggle("open");

    $("#menuToggle").setAttribute("aria-expanded", String(isOpen));

    $("#menuToggle").setAttribute(
        "aria-label",
        isOpen ? "Close navigation" : "Open navigation"
    );
});

document.addEventListener("click", e => {
    const nav = $("#mainNav");
    const toggle = $("#menuToggle");

    if (
        nav.classList.contains("open") &&
        !nav.contains(e.target) &&
        !toggle.contains(e.target)
    ) {
        nav.classList.remove("open");

        toggle.setAttribute("aria-expanded", "false");
        toggle.setAttribute("aria-label", "Open navigation");
    }
});

window.addEventListener("resize", () => {
    if (window.innerWidth > 1024) {
        $("#mainNav").classList.remove("open");

        $("#menuToggle").setAttribute("aria-expanded", "false");
        $("#menuToggle").setAttribute("aria-label", "Open navigation");
    }
});

$$(".nav-link").forEach(a => {
    a.addEventListener("click", () => {
        $("#mainNav").classList.remove("open");
        $("#menuToggle").setAttribute("aria-expanded", "false");

        $$(".nav-link").forEach(n => {
            n.classList.remove("active");
        });

        a.classList.add("active");
    });
});

$("#newsletterForm").addEventListener("submit", e => {
    e.preventDefault();

    const email = $("#newsletterEmail").value.trim();
    const subs = getSaved("novaSubscribers", []);

    if (!subs.includes(email)) {
        subs.push(email);

        localStorage.setItem("novaSubscribers", JSON.stringify(subs));

        $("#newsletterMessage").textContent =
            "You're on the list — welcome to NovaCart!";
    } else {
        $("#newsletterMessage").textContent =
            "You're already on our list. Thank you!";
    }

    $("#newsletterForm").reset();
});

document.addEventListener("keydown", e => {
    if (e.key === "Escape") {
        closeAll();
    }
});

renderProducts();
renderCart();
renderWishlist();
updateCounts();