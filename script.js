/* ─────────────────────────────────────────────
   FORNO NEGRO — script.js v2
   13 melhorias implementadas + Área de Admin
─────────────────────────────────────────────*/
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.10.0/firebase-app.js";
import { getAnalytics } from "https://www.gstatic.com/firebasejs/10.10.0/firebase-analytics.js";
import { getFirestore, collection, doc, setDoc, deleteDoc, onSnapshot } from "https://www.gstatic.com/firebasejs/10.10.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyDwP7vFR8G79-I7GJEnIigX-Z0_ozNRnCw",
  authDomain: "pizzaria-1448a.firebaseapp.com",
  projectId: "pizzaria-1448a",
  storageBucket: "pizzaria-1448a.firebasestorage.app",
  messagingSenderId: "770433098523",
  appId: "1:770433098523:web:cdd95c7309ea298ccda9be",
  measurementId: "G-DD0DSMWP6G"
};

const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);
const db = getFirestore(app);

'use strict';

/* ══════════════════════════════════════════
   CONFIG
══════════════════════════════════════════ */
const WHATSAPP_NUMBER   = '5538991260787'; // (38) 99126-0787
const DELIVERY_FEE      = 5.00;
const FREE_DELIVERY_MIN = 80.00;

const OPERATING_HOURS = {
  closedDays: [],    // Nenhum dia fechado — aberto todos os dias
  openHour:  18, openMin:  0,
  closeHour:  1, closeMin:  0,  // 01:00 do dia seguinte
};

const SIZE_CONFIG = {
  P: { label: 'Pequena', desc: '25cm', mult: 0.72 },
  M: { label: 'Média',   desc: '30cm', mult: 1.00 },
  G: { label: 'Grande',  desc: '35cm', mult: 1.38 },
};

/* ══════════════════════════════════════════
   DADOS DO CARDÁPIO (DEFAULT)
══════════════════════════════════════════ */
const DEFAULT_MENU_ITEMS = [
  { id: 1, category: 'salgadas', hasSize: true, name: 'Margherita Clássica', badge: 'Mais Pedida', desc: 'Molho de tomate artesanal, mozzarella de búfala, tomate cereja e manjericão.', price: 49.90, img: 'img/pizza_margherita.png' },
  { id: 2, category: 'salgadas', hasSize: true, name: 'Pepperoni Supreme', badge: 'Top', desc: 'Fartas fatias de pepperoni premium, mozzarella derretida e orégano selecionado.', price: 54.90, img: 'img/pizza_pepperoni.png' },
  { id: 3, category: 'salgadas', hasSize: true, name: 'Quatro Queijos', badge: null, desc: 'Gorgonzola, mozzarella, parmesão e provolone em uma camada generosa.', price: 56.90, img: 'img/pizza_quatro_queijos.png' },
  { id: 4, category: 'salgadas', hasSize: true, name: 'Frango & Catupiry', badge: 'Favorita', desc: 'Frango grelhado desfiado, catupiry original cremoso e pimenta biquinho.', price: 52.90, img: 'img/pizza_frango_catupiry.png' },
  { id: 5, category: 'salgadas', hasSize: true, name: 'Calabresa Artesanal', badge: null, desc: 'Calabresa fatiada, cebola roxa caramelizada, azeitonas e mozzarella.', price: 47.90, img: 'img/pizza_calabresa.png' },
  { id: 6, category: 'salgadas', hasSize: true, name: 'Portuguesa', badge: null, desc: 'Presunto, ovos caipiras, cebola, azeitonas verdes e mozzarella generosa.', price: 53.90, img: 'img/pizza_portuguesa.png' },
  { id: 7, category: 'doces', hasSize: true, name: 'Nutella com Morango', badge: 'Novidade', desc: 'Cobertura generosa de Nutella, morangos frescos, banana fatiada e açúcar de confeiteiro.', price: 54.90, img: 'img/pizza_margherita.png' },
  { id: 8, category: 'doces', hasSize: true, name: 'Romeu e Julieta', badge: null, desc: 'Goiabada cremosa derretida com queijo minas fresco, crocância da massa artesanal.', price: 48.90, img: 'img/pizza_quatro_queijos.png' },
  { id: 9, category: 'bebidas', hasSize: false, name: 'Coca-Cola 2L', badge: null, desc: 'Coca-Cola gelada, 2 litros. Perfeita para acompanhar sua pizza.', price: 12.90, img: 'img/pizza_pepperoni.png' },
  { id: 10, category: 'bebidas', hasSize: false, name: 'Guaraná Antarctica 2L', badge: null, desc: 'Guaraná Antarctica 2 litros bem gelado, o clássico das mesas brasileiras.', price: 11.90, img: 'img/pizza_calabresa.png' },
  { id: 11, category: 'bebidas', hasSize: false, name: 'Suco Natural 500ml', badge: 'Saudável', desc: 'Suco natural feito na hora — laranja, maracujá ou limão (à escolha).', price: 9.90, img: 'img/pizza_frango_catupiry.png' }
];

let MENU_ITEMS = []; // Populado via Firestore
let isAdmin = sessionStorage.getItem('pizzaria_admin') === 'true';

async function initFirebaseMenu() {
  const menuCol = collection(db, 'menu');
  onSnapshot(menuCol, async (snapshot) => {
    if (snapshot.empty) {
      for (const item of DEFAULT_MENU_ITEMS) {
        await setDoc(doc(menuCol, item.id.toString()), item);
      }
    } else {
      MENU_ITEMS = snapshot.docs.map(doc => doc.data());
      // Ordenar por ID para manter consistência
      MENU_ITEMS.sort((a, b) => a.id - b.id);
      renderMenu(selectedCategory);
      if (document.getElementById('meioameio-overlay').classList.contains('active')) {
        renderMeioAMeioOptions();
      }
    }
  });
}

/* ══════════════════════════════════════════
   DEPOIMENTOS
══════════════════════════════════════════ */
const TESTIMONIALS = [
  {
    name: 'Fernanda Costa', initials: 'FC', color: '#c0392b', rating: 5,
    text: 'A melhor pizza que já comi! Massa artesanal, ingredientes frescos e entrega super rápida. Virei cliente fiel!',
    time: 'há 2 dias',
  },
  {
    name: 'Rafael Mendes', initials: 'RM', color: '#8e44ad', rating: 5,
    text: 'Pedi a Quatro Queijos e a Pepperoni. Chegaram perfeitas, quentinhas e deliciosas. Super recomendo!',
    time: 'há 1 semana',
  },
  {
    name: 'Camila Oliveira', initials: 'CO', color: '#2980b9', rating: 5,
    text: 'Atendimento excelente e pizza incrível! O Frango com Catupiry é simplesmente perfeito. 10/10!',
    time: 'há 5 dias',
  },
  {
    name: 'Lucas Andrade', initials: 'LA', color: '#27ae60', rating: 5,
    text: 'Entrega em tempo recorde! Pedi às 19h e chegou às 19h38. A Portuguesa estava impecável. Nota máxima!',
    time: 'há 3 dias',
  },
];

/* ══════════════════════════════════════════
   ESTADO
══════════════════════════════════════════ */
let cart             = loadCart();
let selectedCategory = 'todas';
let selectedSizes    = {};       // { [pizzaId]: 'P'|'M'|'G' }
let meioAMeioState   = { size: 'M', half1: null, half2: null };

/* ══════════════════════════════════════════
   HELPERS
══════════════════════════════════════════ */
const $  = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);

function formatBRL(value) {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function calcPrice(basePrice, size) {
  return Math.round(basePrice * SIZE_CONFIG[size].mult * 10) / 10;
}

/* ══════════════════════════════════════════
   LOCAL STORAGE
══════════════════════════════════════════ */
function saveCart() {
  try { localStorage.setItem('fornonegro_cart', JSON.stringify(cart)); } catch (e) {}
}
function loadCart() {
  try { return JSON.parse(localStorage.getItem('fornonegro_cart') || '[]'); } catch (e) { return []; }
}

/* ══════════════════════════════════════════
   HORÁRIO DE FUNCIONAMENTO
══════════════════════════════════════════ */
function isOpen() {
  const now  = new Date();
  const day  = now.getDay();
  const mins = now.getHours() * 60 + now.getMinutes();
  const open  = OPERATING_HOURS.openHour  * 60 + OPERATING_HOURS.openMin;  // 18:00 = 1080
  const close = OPERATING_HOURS.closeHour * 60 + OPERATING_HOURS.closeMin; // 01:00 = 60

  if (OPERATING_HOURS.closedDays.includes(day)) return false;

  // Horário overnight: fecha DEPOIS da meia-noite (close < open)
  // Aberto se: hora atual >= abertura OU hora atual < fechamento
  if (close < open) {
    return mins >= open || mins < close;
  }
  return mins >= open && mins < close;
}

function updateStatusBadge() {
  const badge = $('#status-badge');
  const dot   = $('#status-dot');
  const text  = $('#status-text');
  if (!badge) return;
  const open = isOpen();
  badge.className = `status-badge ${open ? 'status-open' : 'status-closed'}`;
  dot.className   = `status-dot ${open ? 'dot-open' : ''}`;
  text.textContent = open ? 'Aberto agora' : 'Fechado';
}

/* ══════════════════════════════════════════
   RENDER CARDÁPIO
══════════════════════════════════════════ */
function renderMenu(category = 'todas') {
  const pizzaGrid = $('#pizza-grid');
  const items = category === 'todas' ? MENU_ITEMS : MENU_ITEMS.filter(i => i.category === category);

  // Initialize default sizes
  items.forEach(item => { if (item.hasSize && !selectedSizes[item.id]) selectedSizes[item.id] = 'M'; });

  pizzaGrid.innerHTML = items.map(item => {
    const size = item.hasSize ? (selectedSizes[item.id] || 'M') : null;
    const displayPrice = item.hasSize ? calcPrice(item.price, size) : item.price;

    const sizesHTML = item.hasSize ? `
      <div class="card-sizes" data-id="${item.id}">
        ${Object.keys(SIZE_CONFIG).map(s => `
          <button class="card-size-btn ${s === (selectedSizes[item.id]||'M') ? 'active':''}"
                  data-size="${s}" data-id="${item.id}">
            ${s}<small>${SIZE_CONFIG[s].desc}</small>
          </button>`).join('')}
      </div>` : '';

    const badgeHTML = item.badge
      ? `<span class="card-badge ${item.category==='doces'?'badge-doce':item.category==='bebidas'?'badge-bebida':''}">${item.badge}</span>`
      : '';

    const adminActionsHTML = isAdmin ? `
      <div class="admin-actions">
        <button class="btn-admin-edit" data-id="${item.id}"><i class="ri-edit-line"></i> Editar</button>
        <button class="btn-admin-del" data-id="${item.id}"><i class="ri-delete-bin-line"></i> Excluir</button>
      </div>` : '';

    return `
      <article class="pizza-card" id="pizza-card-${item.id}">
        <div class="card-img-wrapper">
          <img src="${item.img}" alt="${item.name}" loading="lazy" />
          ${badgeHTML}
        </div>
        <div class="card-body">
          <h3 class="card-name">${item.name}</h3>
          <p class="card-desc">${item.desc}</p>
          ${sizesHTML}
          <div class="card-footer">
            <div class="card-price">
              <span>R$</span>
              <em id="price-display-${item.id}">${displayPrice.toFixed(2).replace('.', ',')}</em>
            </div>
            <button class="btn-add-cart" id="btn-add-${item.id}" data-id="${item.id}"
                    aria-label="Adicionar ${item.name} ao carrinho">
              <i class="ri-add-line"></i> Adicionar
            </button>
          </div>
          ${adminActionsHTML}
        </div>
      </article>`;
  }).join('');

  // Size buttons
  pizzaGrid.querySelectorAll('.card-size-btn').forEach(btn => {
    btn.addEventListener('click', () => selectSize(parseInt(btn.dataset.id, 10), btn.dataset.size));
  });

  // Add to cart buttons
  pizzaGrid.querySelectorAll('.btn-add-cart').forEach(btn => {
    btn.addEventListener('click', () => {
      const id   = parseInt(btn.dataset.id, 10);
      const item = MENU_ITEMS.find(i => i.id === id);
      addToCart(id, item?.hasSize ? (selectedSizes[id] || 'M') : null);
    });
  });

  // Admin Actions
  if (isAdmin) {
    pizzaGrid.querySelectorAll('.btn-admin-edit').forEach(btn => {
      btn.addEventListener('click', () => {
        window.openEditModal(parseInt(btn.dataset.id, 10));
      });
    });
    pizzaGrid.querySelectorAll('.btn-admin-del').forEach(btn => {
      btn.addEventListener('click', () => {
        window.deleteProduct(parseInt(btn.dataset.id, 10));
      });
    });
  }

  // Reveal
  setTimeout(() => {
    pizzaGrid.querySelectorAll('.pizza-card').forEach(el => {
      el.classList.add('reveal');
      revealObserver.observe(el);
    });
  }, 60);
}

function selectSize(pizzaId, size) {
  selectedSizes[pizzaId] = size;
  const card = $(`#pizza-card-${pizzaId}`);
  if (!card) return;
  card.querySelectorAll('.card-size-btn').forEach(b => b.classList.toggle('active', b.dataset.size === size));
  const priceEl = $(`#price-display-${pizzaId}`);
  const item    = MENU_ITEMS.find(i => i.id === pizzaId);
  if (priceEl && item) priceEl.textContent = calcPrice(item.price, size).toFixed(2).replace('.', ',');
}

/* ══════════════════════════════════════════
   CARRINHO — LÓGICA
══════════════════════════════════════════ */
function addToCart(itemId, size) {
  const item = MENU_ITEMS.find(i => i.id === itemId);
  if (!item) return;

  const cartId = item.hasSize ? `${itemId}_${size}` : `${itemId}_UN`;
  const price  = item.hasSize ? calcPrice(item.price, size) : item.price;
  const existing = cart.find(i => i.cartId === cartId);

  if (existing) {
    existing.qty++;
  } else {
    cart.push({
      cartId, id: item.id, name: item.name, price,
      img: item.img, qty: 1, size: item.hasSize ? size : null, isMeioAMeio: false,
    });
  }

  saveCart();
  renderCart();
  animateBadge();
  animateAddButton(itemId);
  const sizeLabel = size ? ` (${size})` : '';
  showToast(`🍕 ${item.name}${sizeLabel} adicionada!`, 'success');
}

function addMeioAMeioToCart() {
  const { half1, half2, size } = meioAMeioState;
  if (!half1 || !half2) return;
  
  const id1 = Math.min(half1.id, half2.id);
  const id2 = Math.max(half1.id, half2.id);
  const cartId = `meioameio_${id1}_${id2}_${size}`;

  const basePrice = Math.max(half1.price, half2.price);
  const price     = calcPrice(basePrice, size);
  
  const existing = cart.find(i => i.cartId === cartId);

  if (existing) {
    existing.qty++;
  } else {
    const names = [half1.name, half2.name].sort().join(' / ');
    cart.push({
      cartId,
      id: null,
      name: names,
      price, img: half1.img, qty: 1, size,
      isMeioAMeio: true,
    });
  }

  saveCart();
  renderCart();
  animateBadge();
  closeMeioAMeio();
  openCart();
  showToast('🍕 Meio a Meio adicionado!', 'success');
}

function changeQty(cartId, delta) {
  const item = cart.find(i => i.cartId === cartId);
  if (!item) return;
  item.qty += delta;
  if (item.qty <= 0) cart = cart.filter(i => i.cartId !== cartId);
  saveCart();
  renderCart();
}

function getSubtotal()    { return cart.reduce((s, i) => s + i.price * i.qty, 0); }
function getDeliveryFee() { return getSubtotal() >= FREE_DELIVERY_MIN ? 0 : DELIVERY_FEE; }
function getTotal()       { return getSubtotal() + getDeliveryFee(); }
function getTotalItems()  { return cart.reduce((s, i) => s + i.qty, 0); }

/* ══════════════════════════════════════════
   RENDER CARRINHO
══════════════════════════════════════════ */
function renderCart() {
  const isEmpty = cart.length === 0;
  const cartEmpty          = $('#cart-empty');
  const cartSubtotal       = $('#cart-subtotal');
  const cartCheckoutAction = $('#cart-checkout-action');
  const checkoutForm       = $('#checkout-form');
  const cartList           = $('#cart-list');
  const cartBadge          = $('#cart-badge');

  cartEmpty.style.display          = isEmpty ? 'flex'  : 'none';
  cartSubtotal.style.display       = isEmpty ? 'none'  : 'flex';
  cartCheckoutAction.style.display = isEmpty ? 'none'  : 'block';
  if (isEmpty) {
    checkoutForm.style.display       = 'none';
    cartCheckoutAction.style.display = 'none';
  }

  cartBadge.textContent = getTotalItems();

  cartList.innerHTML = cart.map(item => {
    const sizeLabel = item.size ? ` · Tamanho ${item.size}` : '';
    const typeLabel = item.isMeioAMeio ? ' · Meio a Meio' : '';
    return `
      <li class="cart-item" id="cart-item-${item.cartId.replace(/[^a-z0-9]/gi,'_')}">
        <img class="cart-item-img" src="${item.img}" alt="${item.name}" />
        <div class="cart-item-info">
          <span class="cart-item-name">${item.name}</span>
          <span class="cart-item-meta">${sizeLabel}${typeLabel}</span>
          <span class="cart-item-price">${formatBRL(item.price * item.qty)}</span>
        </div>
        <div class="cart-item-controls">
          <button class="ctrl-btn remove" data-cartid="${item.cartId}" data-action="decrease" aria-label="Diminuir">−</button>
          <span class="cart-item-qty">${item.qty}</span>
          <button class="ctrl-btn" data-cartid="${item.cartId}" data-action="increase" aria-label="Aumentar">+</button>
        </div>
      </li>`;
  }).join('');

  cartList.querySelectorAll('.ctrl-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      changeQty(btn.dataset.cartid, btn.dataset.action === 'increase' ? 1 : -1);
    });
  });

  // Subtotal + entrega
  const subtotal  = getSubtotal();
  const delivery  = getDeliveryFee();
  const total     = getTotal();
  const isFree    = delivery === 0;

  $('#subtotal-value').textContent  = formatBRL(subtotal);
  $('#delivery-value').textContent  = isFree ? 'Grátis' : formatBRL(delivery);
  $('#delivery-value').className    = isFree ? 'delivery-free' : '';
  $('#delivery-note').textContent   = isFree ? '(Frete grátis!)' : `(grátis acima de ${formatBRL(FREE_DELIVERY_MIN)})`;
  $('#total-value').textContent     = formatBRL(total);
}

/* ══════════════════════════════════════════
   SIDEBAR — ABRIR / FECHAR
══════════════════════════════════════════ */
function openCart() {
  $('#cart-sidebar').classList.add('open');
  $('#cart-overlay').classList.add('active');
  document.body.style.overflow = 'hidden';
}
function closeCart() {
  $('#cart-sidebar').classList.remove('open');
  $('#cart-overlay').classList.remove('active');
  document.body.style.overflow = '';
}

/* ══════════════════════════════════════════
   ANIMAÇÕES
══════════════════════════════════════════ */
function animateBadge() {
  const badge = $('#cart-badge');
  badge.classList.remove('pop');
  void badge.offsetWidth;
  badge.classList.add('pop');
  setTimeout(() => badge.classList.remove('pop'), 400);
}

function animateAddButton(pizzaId) {
  const btn = $(`#btn-add-${pizzaId}`);
  if (!btn) return;
  btn.disabled = true;
  btn.innerHTML = '<i class="ri-check-line"></i> Adicionado!';
  btn.classList.add('btn-added');
  setTimeout(() => {
    btn.disabled = false;
    btn.innerHTML = '<i class="ri-add-line"></i> Adicionar';
    btn.classList.remove('btn-added');
  }, 1600);
}

/* ══════════════════════════════════════════
   TOAST
══════════════════════════════════════════ */
let toastTimer = null;
function showToast(msg, type = '') {
  clearTimeout(toastTimer);
  const toast = $('#toast');
  toast.textContent = msg;
  toast.className = `toast show ${type}`;
  toastTimer = setTimeout(() => { toast.className = 'toast'; }, 2800);
}

/* ══════════════════════════════════════════
   MEIO A MEIO MODAL
══════════════════════════════════════════ */
function openMeioAMeio() {
  meioAMeioState = { size: 'M', half1: null, half2: null };
  // Reset size selector
  $$('#meioameio-size-selector .size-btn').forEach(b => b.classList.toggle('active', b.dataset.size === 'M'));
  renderMeioAMeioOptions();
  updateMeioAMeioPreview();
  $('#meioameio-overlay').classList.add('active');
  document.body.style.overflow = 'hidden';
}

function closeMeioAMeio() {
  $('#meioameio-overlay').classList.remove('active');
  document.body.style.overflow = '';
}

function renderMeioAMeioOptions() {
  const pizzas = MENU_ITEMS.filter(i => i.hasSize); // salgadas + doces, not bebidas

  const makeOption = (pizza, half) => `
    <div class="half-option" data-id="${pizza.id}" data-half="${half}" tabindex="0" role="button" aria-label="Selecionar ${pizza.name}">
      <img src="${pizza.img}" alt="${pizza.name}" />
      <span>${pizza.name}</span>
    </div>`;

  const half1Grid = $('#half1-grid');
  const half2Grid = $('#half2-grid');
  half1Grid.innerHTML = pizzas.map(p => makeOption(p, '1')).join('');
  half2Grid.innerHTML = pizzas.map(p => makeOption(p, '2')).join('');

  const selectHalf = (grid, half) => {
    grid.querySelectorAll('.half-option').forEach(opt => {
      opt.addEventListener('click', () => {
        grid.querySelectorAll('.half-option').forEach(o => o.classList.remove('selected'));
        opt.classList.add('selected');
        const id = parseInt(opt.dataset.id, 10);
        meioAMeioState[`half${half}`] = MENU_ITEMS.find(i => i.id === id);
        updateMeioAMeioPreview();
      });
      opt.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') opt.click(); });
    });
  };
  selectHalf(half1Grid, 1);
  selectHalf(half2Grid, 2);
}

function updateMeioAMeioPreview() {
  const { half1, half2, size } = meioAMeioState;
  const preview = $('#meioameio-preview');
  const btnAdd  = $('#btn-add-meioameio');
  if (half1 && half2) {
    preview.style.display = 'flex';
    $('#preview-img1').src        = half1.img;
    $('#preview-name1').textContent = half1.name;
    $('#preview-img2').src        = half2.img;
    $('#preview-name2').textContent = half2.name;
    const price = calcPrice(Math.max(half1.price, half2.price), size);
    $('#preview-price').textContent = formatBRL(price);
    btnAdd.disabled = false;
  } else {
    preview.style.display = 'none';
    btnAdd.disabled = true;
  }
}

/* ══════════════════════════════════════════
   CHECKOUT — VALIDAÇÃO
══════════════════════════════════════════ */
function showCheckout() {
  $('#cart-checkout-action').style.display = 'none';
  $('#checkout-form').style.display = 'flex';
}

function validateForm() {
  let ok = true;
  ['input-nome', 'input-endereco', 'select-pagamento'].forEach(id => {
    const el = $(`#${id}`); el.classList.remove('error');
    if (!el.value.trim()) { el.classList.add('error'); ok = false; }
  });
  const troco = $('#input-troco');
  troco.classList.remove('error');
  if ($('#select-pagamento').value === 'Dinheiro' && !troco.value) {
    troco.classList.add('error'); ok = false;
  }
  if (!ok) showToast('⚠️ Preencha todos os campos obrigatórios.', 'error');
  return ok;
}

/* ══════════════════════════════════════════
   CONFIRMAÇÃO DE PEDIDO
══════════════════════════════════════════ */
function showConfirmation() {
  $('#confirmation-overlay').classList.add('active');
}
function hideConfirmation() {
  $('#confirmation-overlay').classList.remove('active');
  cart = [];
  saveCart();
  renderCart();
  $('#checkout-form').style.display = 'none';
  closeCart();
}

/* ══════════════════════════════════════════
   WHATSAPP
══════════════════════════════════════════ */
function buildWhatsAppMessage() {
  const nome      = $('#input-nome').value.trim();
  const cep       = $('#input-cep').value.trim();
  const endereco  = $('#input-endereco').value.trim();
  const pagamento = $('#select-pagamento').value;
  const troco     = $('#input-troco').value
    ? `R$ ${parseFloat($('#input-troco').value).toFixed(2).replace('.', ',')}` : null;

  const itens = cart.map(item => {
    const sizeLabel = item.size ? ` (${SIZE_CONFIG[item.size].label})` : '';
    const typeLabel = item.isMeioAMeio ? ' [Meio a Meio]' : '';
    return `  • ${item.qty}x ${item.name}${sizeLabel}${typeLabel} — ${formatBRL(item.price * item.qty)}`;
  }).join('\n');

  const subtotal = getSubtotal();
  const delivery = getDeliveryFee();
  const total    = getTotal();

  let msg = `🍕 *NOVO PEDIDO — In House*\n`;
  msg += `────────────────────────\n`;
  msg += `👤 *Cliente:* ${nome}\n`;
  msg += `📍 *Endereço:* ${endereco}`;
  if (cep) msg += ` (CEP: ${cep})`;
  msg += `\n\n`;
  msg += `📋 *Itens do Pedido:*\n${itens}\n\n`;
  msg += `💵 Subtotal: ${formatBRL(subtotal)}\n`;
  msg += `🛵 Entrega: ${delivery === 0 ? 'Grátis' : formatBRL(delivery)}\n`;
  msg += `💰 *Total: ${formatBRL(total)}*\n`;
  msg += `💳 *Pagamento:* ${pagamento}`;
  if (pagamento === 'Dinheiro' && troco) msg += `\n   💵 Troco para: ${troco}`;
  msg += `\n────────────────────────\n✅ Aguardo confirmação!`;
  return encodeURIComponent(msg);
}

function finalizarPedido() {
  if (cart.length === 0) { showToast('🛒 Adicione pizzas primeiro!', 'error'); return; }
  if (!validateForm()) return;
  if (!isOpen()) showToast('⚠️ Estamos fechados agora — o pedido ainda será enviado.', 'error');
  const url = `https://api.whatsapp.com/send?phone=${WHATSAPP_NUMBER}&text=${buildWhatsAppMessage()}`;
  window.open(url, '_blank', 'noopener,noreferrer');
  setTimeout(showConfirmation, 600);
}

/* ══════════════════════════════════════════
   TESTIMONIALS
══════════════════════════════════════════ */
function renderTestimonials() {
  const grid = $('#testimonials-grid');
  if (!grid) return;
  grid.innerHTML = TESTIMONIALS.map(t => `
    <article class="testimonial-card">
      <div class="testimonial-header">
        <div class="testimonial-avatar" style="background:${t.color}">${t.initials}</div>
        <div class="testimonial-info">
          <strong class="testimonial-name">${t.name}</strong>
          <span class="testimonial-time">${t.time}</span>
        </div>
      </div>
      <div class="testimonial-stars">${'★'.repeat(t.rating)}${'☆'.repeat(5 - t.rating)}</div>
      <p class="testimonial-text">"${t.text}"</p>
    </article>`).join('');

  setTimeout(() => {
    grid.querySelectorAll('.testimonial-card').forEach(el => {
      el.classList.add('reveal');
      revealObserver.observe(el);
    });
  }, 60);
}

/* ══════════════════════════════════════════
   SCROLL REVEAL
══════════════════════════════════════════ */
const revealStyle = document.createElement('style');
revealStyle.textContent = `
  .reveal { opacity: 0; transform: translateY(28px); transition: opacity 0.55s ease, transform 0.55s ease; }
  .reveal.visible { opacity: 1; transform: translateY(0); }
`;
document.head.appendChild(revealStyle);

const revealObserver = new IntersectionObserver(entries => {
  entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('visible'); revealObserver.unobserve(e.target); } });
}, { threshold: 0.1 });

function initReveal() {
  $$('.feature-item').forEach(el => { el.classList.add('reveal'); revealObserver.observe(el); });
}

/* ══════════════════════════════════════════
   PARTICLES
══════════════════════════════════════════ */
function initParticles() {
  const container = $('#hero-particles');
  if (!container) return;
  const colors = ['rgba(192,57,43,0.5)', 'rgba(243,156,18,0.4)', 'rgba(241,196,15,0.3)'];
  const count  = window.innerWidth < 768 ? 6 : 12;
  for (let i = 0; i < count; i++) {
    const p = document.createElement('div');
    p.className = 'particle';
    const size = Math.random() * 5 + 3;
    Object.assign(p.style, {
      width: size + 'px', height: size + 'px',
      left: (Math.random() * 100) + '%', top: (Math.random() * 100) + '%',
      background: colors[Math.floor(Math.random() * colors.length)],
      '--dur':   (Math.random() * 6 + 5).toFixed(1) + 's',
      '--delay': (Math.random() * 3).toFixed(1) + 's',
      '--tx':    (Math.random() * 40 - 20).toFixed(0) + 'px',
      '--ty':    (Math.random() * 40 - 30).toFixed(0) + 'px',
    });
    container.appendChild(p);
  }
}

/* ══════════════════════════════════════════
   CEP MASK
══════════════════════════════════════════ */
function initCepMask() {
  const cep = $('#input-cep');
  if (!cep) return;
  cep.addEventListener('input', e => {
    let v = e.target.value.replace(/\D/g, '').slice(0, 8);
    if (v.length > 5) v = v.slice(0, 5) + '-' + v.slice(5);
    e.target.value = v;
  });
}

/* ══════════════════════════════════════════
   PWA
══════════════════════════════════════════ */
function initPWA() {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
}

/* ══════════════════════════════════════════
   NAVBAR SCROLL
══════════════════════════════════════════ */
function initNavbar() {
  const onScroll = () => $('#navbar').classList.toggle('scrolled', window.scrollY > 60);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
}

/* ══════════════════════════════════════════
   EVENTS
══════════════════════════════════════════ */
function initEvents() {
  // Cart open/close
  $('#cart-trigger').addEventListener('click', openCart);
  $('#cart-close').addEventListener('click', closeCart);
  $('#cart-overlay').addEventListener('click', closeCart);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { closeCart(); closeMeioAMeio(); } });

  // Checkout
  $('#btn-ir-checkout').addEventListener('click', showCheckout);
  $('#btn-finalizar').addEventListener('click', finalizarPedido);

  // Confirmation
  $('#btn-confirmation-close').addEventListener('click', hideConfirmation);

  // Troco condicional
  $('#select-pagamento').addEventListener('change', () => {
    const isDinheiro = $('#select-pagamento').value === 'Dinheiro';
    $('#troco-group').style.display = isDinheiro ? 'flex' : 'none';
    if (!isDinheiro) $('#input-troco').value = '';
  });

  // Clear errors on input
  ['input-nome', 'input-endereco', 'select-pagamento', 'input-troco'].forEach(id => {
    const el = $(`#${id}`);
    if (el) { el.addEventListener('input', () => el.classList.remove('error')); el.addEventListener('change', () => el.classList.remove('error')); }
  });

  // Meio a Meio triggers
  ['btn-meioameio-hero', 'btn-meioameio-strip'].forEach(id => {
    $(`#${id}`)?.addEventListener('click', openMeioAMeio);
  });
  $('#meioameio-close').addEventListener('click', closeMeioAMeio);
  $('#btn-cancel-meioameio').addEventListener('click', closeMeioAMeio);
  $('#meioameio-overlay').addEventListener('click', e => { if (e.target === $('#meioameio-overlay')) closeMeioAMeio(); });
  $('#btn-add-meioameio').addEventListener('click', addMeioAMeioToCart);

  // Meio a Meio size selector
  $$('#meioameio-size-selector .size-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      $$('#meioameio-size-selector .size-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      meioAMeioState.size = btn.dataset.size;
      updateMeioAMeioPreview();
    });
  });

  // Category tabs
  $$('.cat-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      $$('.cat-tab').forEach(t => { t.classList.remove('active'); t.setAttribute('aria-selected', 'false'); });
      tab.classList.add('active');
      tab.setAttribute('aria-selected', 'true');
      selectedCategory = tab.dataset.cat;
      renderMenu(selectedCategory);
    });
  });

  // ═══════════════════════════════
  // ADMIN EVENTS
  // ═══════════════════════════════
  $('#btn-admin-trigger').addEventListener('click', (e) => {
    e.preventDefault();
    if (!isAdmin) $('#admin-login-overlay').classList.add('active');
  });

  $('#admin-login-close').addEventListener('click', () => $('#admin-login-overlay').classList.remove('active'));
  $('#btn-admin-cancel').addEventListener('click', () => $('#admin-login-overlay').classList.remove('active'));

  $('#btn-admin-login').addEventListener('click', () => {
    const email = $('#admin-email').value;
    const pwd = $('#admin-password').value;
    if (email === 'pizza@gmail.com' && pwd === '1234') {
      isAdmin = true;
      sessionStorage.setItem('pizzaria_admin', 'true');
      $('#admin-login-overlay').classList.remove('active');
      showToast('Bem-vindo, Administrador!', 'success');
      window.updateAdminUI();
    } else {
      showToast('Credenciais inválidas!', 'error');
    }
  });

  $('#btn-admin-logout').addEventListener('click', () => {
    isAdmin = false;
    sessionStorage.removeItem('pizzaria_admin');
    showToast('Logout realizado.', 'success');
    window.updateAdminUI();
  });

  $('#btn-admin-add-product').addEventListener('click', () => {
    window.openEditModal();
  });

  $('#admin-edit-image-file').addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file && file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          let width = img.width;
          let height = img.height;
          
          if (width > 600) {
            height = Math.round((height * 600) / width);
            width = 600;
          }
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, width, height);
          
          const base64Data = canvas.toDataURL('image/webp', 0.85);
          $('#admin-edit-image-preview').src = base64Data;
          $('#admin-edit-image-data').value = base64Data;
        };
        img.src = event.target.result;
      };
      reader.readAsDataURL(file);
    }
  });

  $('#admin-edit-close').addEventListener('click', () => $('#admin-edit-overlay').classList.remove('active'));
  $('#btn-admin-edit-cancel').addEventListener('click', () => $('#admin-edit-overlay').classList.remove('active'));

  $('#btn-admin-edit-save').addEventListener('click', async () => {
    const btn = $('#btn-admin-edit-save');
    btn.disabled = true;
    btn.innerHTML = '<i class="ri-loader-line ri-spin"></i> Salvando...';

    const idVal = $('#admin-edit-id').value;
    const isNew = !idVal;
    const id = isNew ? Date.now() : parseInt(idVal, 10);

    const priceVal = $('#admin-edit-price').value.replace(',', '.');

    const item = {
      id: id,
      name: $('#admin-edit-name').value,
      category: $('#admin-edit-category').value,
      price: parseFloat(priceVal) || 0,
      badge: $('#admin-edit-badge').value || null,
      hasSize: $('#admin-edit-hassize').checked,
      img: $('#admin-edit-image-data').value || 'img/pizza_margherita.png',
      desc: $('#admin-edit-desc').value
    };

    try {
      await setDoc(doc(collection(db, 'menu'), id.toString()), item);
      $('#admin-edit-overlay').classList.remove('active');
      showToast('Produto salvo com sucesso!', 'success');
    } catch (e) {
      console.error(e);
      showToast('Erro ao salvar produto.', 'error');
    } finally {
      btn.disabled = false;
      btn.innerHTML = '<i class="ri-save-line"></i> Salvar Produto';
    }
  });
}

// Global functions for Admin so they can be accessed dynamically
window.updateAdminUI = function() {
  const banner = $('#admin-banner');
  const addContainer = $('#admin-add-container');
  if (isAdmin) {
    document.body.classList.add('theme-admin');
    if (banner) banner.style.display = 'flex';
    if (addContainer) addContainer.style.display = 'block';
  } else {
    document.body.classList.remove('theme-admin');
    if (banner) banner.style.display = 'none';
    if (addContainer) addContainer.style.display = 'none';
  }
  renderMenu(selectedCategory);
}

window.openEditModal = function(pizzaId = null) {
  const title = $('#admin-edit-title');
  const fileInput = $('#admin-edit-image-file');
  if (fileInput) fileInput.value = '';

  if (pizzaId) {
    const item = MENU_ITEMS.find(i => i.id === pizzaId);
    if (item) {
      title.textContent = "Editar Produto";
      $('#admin-edit-id').value = item.id;
      $('#admin-edit-name').value = item.name;
      $('#admin-edit-category').value = item.category;
      $('#admin-edit-price').value = item.price;
      $('#admin-edit-badge').value = item.badge || '';
      $('#admin-edit-hassize').checked = item.hasSize;
      $('#admin-edit-image-data').value = item.img;
      $('#admin-edit-image-preview').src = item.img || 'img/pizza_margherita.png';
      $('#admin-edit-desc').value = item.desc;
    }
  } else {
    title.textContent = "Adicionar Produto";
    $('#admin-edit-id').value = '';
    $('#admin-edit-name').value = '';
    $('#admin-edit-category').value = 'salgadas';
    $('#admin-edit-price').value = '';
    $('#admin-edit-badge').value = '';
    $('#admin-edit-hassize').checked = true;
    $('#admin-edit-image-data').value = 'img/pizza_margherita.png';
    $('#admin-edit-image-preview').src = 'img/pizza_margherita.png';
    $('#admin-edit-desc').value = '';
  }
  $('#admin-edit-overlay').classList.add('active');
}

window.deleteProduct = async function(pizzaId) {
  if (confirm('Tem certeza que deseja excluir este produto do cardápio?')) {
    try {
      await deleteDoc(doc(collection(db, 'menu'), pizzaId.toString()));
      showToast('Produto excluído com sucesso.', 'success');
    } catch (e) {
      console.error(e);
      showToast('Erro ao excluir produto.', 'error');
    }
  }
}

/* ══════════════════════════════════════════
   INIT
══════════════════════════════════════════ */
document.addEventListener('DOMContentLoaded', () => {
  initParticles();
  initNavbar();
  initReveal();
  window.updateAdminUI(); // Apply the theme if already logged in via SessionStorage
  renderCart();
  renderTestimonials();
  updateStatusBadge();
  setInterval(updateStatusBadge, 60_000); // atualiza a cada minuto
  initCepMask();
  initEvents();
  initPWA();

  // Initialize Firebase sync for Menu
  initFirebaseMenu();
});
