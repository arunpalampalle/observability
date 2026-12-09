cat > frontend/app.js <<'EOF'
const API_URL = '/api/products';

let products = [];
let cart = [];
let selectedCategory = 'All';

const grid = document.getElementById('productGrid');
const message = document.getElementById('message');
const searchInput = document.getElementById('searchInput');

function money(value) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0
  }).format(value);
}

async function loadProducts() {
  try {
    message.textContent = 'Loading products...';

    const response = await fetch(API_URL);
    if (!response.ok) throw new Error(`API returned ${response.status}`);

    const result = await response.json();
    products = result.data || [];

    renderProducts();
  } catch (error) {
    console.error('Product loading failed:', error);
    message.textContent =
      'Unable to load products. Please check the Product Catalog API.';
  }
}

function renderProducts() {
  const search = searchInput.value.trim().toLowerCase();

  const filtered = products.filter(product => {
    const matchesSearch =
      product.name.toLowerCase().includes(search) ||
      product.category.toLowerCase().includes(search);

    const matchesCategory =
      selectedCategory === 'All' ||
      product.category === selectedCategory;

    return matchesSearch && matchesCategory;
  });

  message.textContent = `${filtered.length} product(s) found`;

  grid.innerHTML = filtered.map(product => `
    <article class="product-card">
      <img
        src="${product.image}"
        alt="${product.name}"
        onerror="this.src='https://placehold.co/400x300?text=Product'"
      >
      <div class="product-info">
        <span class="product-category">${product.category}</span>
        <h3>${product.name}</h3>
        <p>${product.description}</p>
        <div class="product-bottom">
          <strong>${money(product.price)}</strong>
          <button class="add-button" data-id="${product.id}">
            Add to cart
          </button>
        </div>
        <small>${product.stock} in stock</small>
      </div>
    </article>
  `).join('');

  grid.querySelectorAll('.add-button').forEach(button => {
    button.addEventListener('click', () => {
      addToCart(Number(button.dataset.id));
    });
  });
}

function addToCart(id) {
  const product = products.find(item => item.id === id);
  if (!product) return;

  const existing = cart.find(item => item.id === id);

  if (existing) {
    if (existing.quantity >= product.stock) {
      alert('Maximum available stock reached.');
      return;
    }
    existing.quantity++;
  } else {
    cart.push({ ...product, quantity: 1 });
  }

  renderCart();
}

function renderCart() {
  document.getElementById('cartCount').textContent =
    cart.reduce((sum, item) => sum + item.quantity, 0);

  document.getElementById('cartItems').innerHTML = cart.length
    ? cart.map(item => `
        <div class="cart-item">
          <span>${item.name} × ${item.quantity}</span>
          <strong>${money(item.price * item.quantity)}</strong>
        </div>
      `).join('')
    : '<p>Your cart is empty.</p>';

  const total = cart.reduce(
    (sum, item) => sum + item.price * item.quantity, 0
  );

  document.getElementById('cartTotal').textContent =
    `Total: ${money(total)}`;
}

searchInput.addEventListener('input', renderProducts);

document.querySelectorAll('.category-button').forEach(button => {
  button.addEventListener('click', () => {
    selectedCategory = button.dataset.category;

    document.querySelectorAll('.category-button').forEach(item => {
      item.classList.toggle('active', item === button);
    });

    renderProducts();
  });
});

document.getElementById('cartButton').addEventListener('click', () => {
  const section = document.getElementById('cartSection');
  section.hidden = !section.hidden;

  if (!section.hidden) {
    section.scrollIntoView({ behavior: 'smooth' });
  }
});

document.getElementById('clearCart').addEventListener('click', () => {
  cart = [];
  renderCart();
});

loadProducts();
renderCart();
EOF
