let products = [];
let cart = JSON.parse(localStorage.getItem('nexaCart')) || [];
let currentStep = 1;
let orderData = {};

const API = 'https://fakestoreapi.com/products';

const $ = id => document.getElementById(id);
const productsContainer = $('productsContainer');
const searchInput = $('searchInput');
const categoryFilter = $('categoryFilter');
const sortFilter = $('sortFilter');
const priceRange = $('priceRange');
const priceValue = $('priceValue');
const cartCount = $('cartCount');
const cartPanel = $('cartPanel');
const cartOverlay = $('cartOverlay');
const cartContent = $('cartContent');
const cartTotal = $('cartTotal');
const toast = $('toast');
const checkoutSteps = $('checkoutSteps');
const checkoutBody = $('checkoutBody');
const checkoutFooter = $('checkoutFooter');

async function loadProducts() {
  try {
    const res = await fetch(API);
    const data = await res.json();
    products = data.map(p => ({
      id: p.id,
      name: p.title,
      price: p.price,
      category: p.category,
      image: p.image,
      description: p.description
    }));
    populateCategories();
    renderProducts();
  } catch {
    productsContainer.innerHTML = '<div class="loader"><p>Erreur de chargement. Vérifie ta connexion.</p></div>';
  }
}

function populateCategories() {
  const cats = [...new Set(products.map(p => p.category))];
  cats.forEach(c => {
    const opt = document.createElement('option');
    opt.value = c;
    opt.textContent = c.charAt(0).toUpperCase() + c.slice(1);
    categoryFilter.appendChild(opt);
  });
}

function getFiltered() {
  const q = searchInput.value.toLowerCase();
  const cat = categoryFilter.value;
  const max = parseFloat(priceRange.value);
  const sort = sortFilter.value;

  let res = products.filter(p =>
    (p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q)) &&
    (cat === 'all' || p.category === cat) &&
    p.price <= max
  );

  if (sort === 'price-asc') res.sort((a, b) => a.price - b.price);
  else if (sort === 'price-desc') res.sort((a, b) => b.price - a.price);
  else if (sort === 'name') res.sort((a, b) => a.name.localeCompare(b.name));

  return res;
}

function renderProducts() {
  const list = getFiltered();
  if (!list.length) {
    productsContainer.innerHTML = '<div class="loader"><p>Aucun produit trouvé.</p></div>';
    return;
  }
  productsContainer.innerHTML = list.map(p => `
    <div class="product-card">
      <div class="img-wrap">
        <img src="${p.image}" alt="${p.name}" loading="lazy">
      </div>
      <div class="product-info">
        <span class="category">${p.category}</span>
        <h3>${p.name}</h3>
        <p class="desc">${p.description}</p>
        <div class="price-row">
          <span class="price">${p.price.toFixed(2)} $</span>
          <button class="add-btn" onclick="addToCart(${p.id})">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
              <path d="M12 5v14M5 12h14"/>
            </svg>
          </button>
        </div>
      </div>
    </div>
  `).join('');
}

searchInput.addEventListener('input', renderProducts);
categoryFilter.addEventListener('change', renderProducts);
sortFilter.addEventListener('change', renderProducts);
priceRange.addEventListener('input', () => {
  priceValue.textContent = priceRange.value;
  renderProducts();
});

function addToCart(id) {
  const p = products.find(x => x.id === id);
  const existing = cart.find(x => x.id === id);
  if (existing) {
    existing.qty++;
  } else {
    cart.push({ ...p, qty: 1 });
  }
  updateCart();
  showToast(`${p.name.slice(0, 40)}… ajouté`);
}

function removeFromCart(id) {
  cart = cart.filter(x => x.id !== id);
  updateCart();
}

function changeQty(id, delta) {
  const item = cart.find(x => x.id === id);
  if (!item) return;
  item.qty += delta;
  if (item.qty <= 0) {
    removeFromCart(id);
    return;
  }
  updateCart();
}

function updateCart() {
  localStorage.setItem('nexaCart', JSON.stringify(cart));
  cartCount.textContent = cart.reduce((s, i) => s + i.qty, 0);
  renderCartStep1();
}

function renderCartStep1() {
  if (!cart.length) {
    cartContent.innerHTML = '<p class="empty-cart">Votre panier est vide.</p>';
    cartTotal.textContent = '0.00 $';
    return;
  }

  const total = cart.reduce((s, i) => s + i.price * i.qty, 0);
  cartTotal.textContent = `${total.toFixed(2)} $`;

  cartContent.innerHTML = cart.map(i => `
    <div class="cart-item">
      <img src="${i.image}" alt="${i.name}">
      <div class="cart-item-info">
        <h4>${i.name}</h4>
        <div class="item-price">${(i.price * i.qty).toFixed(2)} $</div>
      </div>
      <div class="cart-item-qty">
        <button onclick="changeQty(${i.id}, -1)">−</button>
        <span>${i.qty}</span>
        <button onclick="changeQty(${i.id}, 1)">+</button>
      </div>
      <button class="remove-btn" onclick="removeFromCart(${i.id})">✕</button>
    </div>
  `).join('');
}

function showToast(msg) {
  toast.textContent = msg;
  toast.classList.add('show');
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => toast.classList.remove('show'), 2000);
}

/* ─── Checkout Steps ─── */

function goToStep(step) {
  currentStep = step;
  document.querySelectorAll('.step-panel').forEach(el => el.classList.remove('active'));
  document.getElementById(`step${step}`).classList.add('active');

  document.querySelectorAll('.step-item').forEach(el => {
    el.classList.remove('active', 'done');
    const s = parseInt(el.dataset.step);
    if (s === step) el.classList.add('active');
    else if (s < step) el.classList.add('done');
  });

  if (step === 1) {
    renderCartStep1();
    cartTotal.textContent = `${cart.reduce((s, i) => s + i.price * i.qty, 0).toFixed(2)} $`;
  }
}

function validateStep2() {
  const fields = [
    { id: 'addrName', label: 'Nom' },
    { id: 'addrEmail', label: 'Email' },
    { id: 'addrLine', label: 'Adresse' },
    { id: 'addrCity', label: 'Ville' },
    { id: 'addrZip', label: 'Code postal' },
    { id: 'addrPhone', label: 'Téléphone' }
  ];
  let valid = true;
  fields.forEach(f => {
    const el = document.getElementById(f.id);
    if (!el.value.trim()) {
      el.classList.add('error');
      valid = false;
    } else {
      el.classList.remove('error');
    }
  });
  if (!valid) showToast('Veuillez remplir tous les champs.');
  return valid;
}

function validateStep3() {
  const fields = [
    { id: 'cardName', label: 'Nom sur la carte' },
    { id: 'cardNumber', label: 'Numéro de carte' },
    { id: 'cardExpiry', label: 'Date d\'expiration' },
    { id: 'cardCvv', label: 'CVV' }
  ];
  let valid = true;
  fields.forEach(f => {
    const el = document.getElementById(f.id);
    if (!el.value.trim()) {
      el.classList.add('error');
      valid = false;
    } else {
      el.classList.remove('error');
    }
  });
  if (!valid) showToast('Veuillez remplir tous les champs.');
  return valid;
}

function buildConfirmation() {
  const total = cart.reduce((s, i) => s + i.price * i.qty, 0);

  orderData = {
    address: {
      name: $('addrName').value,
      email: $('addrEmail').value,
      line: $('addrLine').value,
      city: $('addrCity').value,
      zip: $('addrZip').value,
      phone: $('addrPhone').value
    },
    payment: {
      card: $('cardNumber').value.slice(-4)
    }
  };

  $('confOrder').innerHTML = `
    <h4>Récapitulatif</h4>
    ${cart.map(i => `
      <div class="conf-order-item">
        <span>${i.name.slice(0, 30)} × ${i.qty}</span>
        <span>${(i.price * i.qty).toFixed(2)} $</span>
      </div>
    `).join('')}
    <div class="conf-order-total">
      <span>Total</span>
      <span>${total.toFixed(2)} $</span>
    </div>
  `;

  $('confDetails').innerHTML = `
    <strong>Livraison :</strong><br>
    ${orderData.address.name}<br>
    ${orderData.address.line}<br>
    ${orderData.address.city}, ${orderData.address.zip}<br>
    ${orderData.address.email}<br>
    ${orderData.address.phone}<br><br>
    <strong>Paiement :</strong> Carte se terminant par **** ${orderData.payment.card}
  `;
}

/* ─── Event Listeners ─── */

function autofillForms() {
  $('addrName').value = 'Jean Dupont';
  $('addrEmail').value = 'jean.dupont@email.com';
  $('addrLine').value = '123 Rue de Rivoli';
  $('addrCity').value = 'Paris';
  $('addrZip').value = '75001';
  $('addrPhone').value = '06 12 34 56 78';
  $('cardName').value = 'JEAN DUPONT';
  $('cardNumber').value = '4242 4242 4242 4242';
  $('cardExpiry').value = '12/28';
  $('cardCvv').value = '123';
}

$('cartBtn').addEventListener('click', () => {
  currentStep = 1;
  goToStep(1);
  renderCartStep1();
  autofillForms();
  cartPanel.classList.add('open');
  cartOverlay.classList.add('active');
});

$('closeCart').addEventListener('click', () => {
  cartPanel.classList.remove('open');
  cartOverlay.classList.remove('active');
});

cartOverlay.addEventListener('click', () => {
  cartPanel.classList.remove('open');
  cartOverlay.classList.remove('active');
});

$('step1Next').addEventListener('click', () => {
  if (!cart.length) {
    showToast('Votre panier est vide');
    return;
  }
  goToStep(2);
});

$('step2Back').addEventListener('click', () => goToStep(1));
$('step2Next').addEventListener('click', () => {
  if (validateStep2()) goToStep(3);
});

$('step3Back').addEventListener('click', () => goToStep(2));
$('step3Next').addEventListener('click', () => {
  if (validateStep3()) {
    buildConfirmation();
    goToStep(4);
  }
});

$('step4Done').addEventListener('click', () => {
  cart = [];
  updateCart();
  cartPanel.classList.remove('open');
  cartOverlay.classList.remove('active');
  showToast('Commande confirmée ! Merci.');
});

updateCart();
loadProducts();
