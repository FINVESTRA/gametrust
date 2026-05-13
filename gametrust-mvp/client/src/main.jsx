import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { createClient } from '@supabase/supabase-js';
import { CartProvider, useCart } from './CartContext';
import ProductDetail from './ProductDetail';
import OrdersPage from './OrdersPage';
import ProfilePage from './ProfilePage';
import AdminPage from './AdminPage';
import './style.css';
import logoGameTrust from './assets/logogametrust.jpg';
import logoYoutube from './assets/logoyoutube.png';
import logoFacebook from './assets/logofacebook.png';
import logoInstagram from './assets/logoinstagram.png';
import logoTiktok from './assets/logotiktok.png';
import logoDiscord from './assets/logodiscord.png';
import logoDana from './assets/logodana.png';
import logoGopay from './assets/Logogopay.png';
import logoBca from './assets/logobca.png';

const API = import.meta.env.VITE_API_URL || 'http://localhost:4001/api';
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || '';
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || '';
const MIDTRANS_CLIENT_KEY = import.meta.env.VITE_MIDTRANS_CLIENT_KEY || '';
const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
const DISPLAY_GAME = 'Lagend of Ymir';
const DISPLAY_GAME_LABEL = 'Legend Of Ymir';
const HOME_CATEGORIES = ['Semua', DISPLAY_GAME];
const DISPLAY_PRODUCT_IMAGE = 'https://assets-prd.ignimgs.com/2024/02/06/untitled-1-1707251485274.jpg';
const CART_ICON_IMAGE = 'https://static.vecteezy.com/system/resources/previews/020/713/361/non_2x/isolate-shopping-cart-flat-icon-shoping-icon-free-vector.jpg';

// Load Midtrans Snap script
function loadMidtransScript() {
  return new Promise((resolve, reject) => {
    if (window.snap) {
      resolve();
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://app.sandbox.midtrans.com/snap/snap.js';
    script.setAttribute('data-client-key', MIDTRANS_CLIENT_KEY);
    script.onload = resolve;
    script.onerror = reject;
    document.body.appendChild(script);
  });
}

function money(n) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0
  }).format(n || 0);
}

function number(n) {
  return new Intl.NumberFormat('id-ID').format(n || 0);
}

function toneFromIndex(index) {
  const tones = ['tone-1', 'tone-2', 'tone-3', 'tone-4', 'tone-5', 'tone-6'];
  return tones[index % tones.length];
}

function isDisplayGame(item) {
  if (!item) return false;
  return item.game === DISPLAY_GAME;
}

function App() {
  const initialPath = window.location.pathname;
  const [route, setRoute] = useState(initialPath.startsWith('/auth') ? 'auth' : initialPath.startsWith('/admin') ? 'admin' : 'home');
  const [session, setSession] = useState(null);
  const [user, setUser] = useState(null);

  const [mode, setMode] = useState('buy');
  const [authMode, setAuthMode] = useState('login');
  const [form, setForm] = useState({ name: '', identity: '', password: '' });

  const [items, setItems] = useState([]);
  const [adminProducts, setAdminProducts] = useState([]);
  const [productForm, setProductForm] = useState({ title: '', game: '', description: '', price: '', stock: '', category: '', badge: '' });
  const [dashboard, setDashboard] = useState({
    items: [],
    categories: HOME_CATEGORIES,
    stats: {
      totalTransactions: 0,
      totalBuyOrders: 0,
      totalSellRequests: 0,
      totalUsers: 0,
      totalTraders: 0
    },
    updatedAt: ''
  });

  const [selectedCategory, setSelectedCategory] = useState('Semua');
  const [sell, setSell] = useState({ title: '', game: '', description: '', asking_price: '' });
  const [message, setMessage] = useState('');
  const [searchInput, setSearchInput] = useState('');

  // Cart hook
  const { cart, addToCart, removeFromCart, updateQuantity, clearCart, cartCount, cartTotal } = useCart();

  const authToken = session?.access_token || '';
  const headers = authToken
    ? { Authorization: `Bearer ${authToken}`, 'Content-Type': 'application/json' }
    : { 'Content-Type': 'application/json' };

  const navigate = useCallback((path) => {
    if (window.location.pathname !== path) {
      window.history.pushState({}, '', path);
    }
    setRoute(path.startsWith('/auth') ? 'auth' : path.startsWith('/admin') ? 'admin' : 'home');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const handlePopstate = () => {
      setRoute(window.location.pathname.startsWith('/auth') ? 'auth' : window.location.pathname.startsWith('/admin') ? 'admin' : 'home');
    };
    window.addEventListener('popstate', handlePopstate);
    return () => window.removeEventListener('popstate', handlePopstate);
  }, []);

  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (active) setSession(data.session || null);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (active) setSession(nextSession);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (route === 'auth' && session) {
      navigate('/');
    }
  }, [route, session, navigate]);

  async function api(path, options = {}) {
    const res = await fetch(API + path, {
      ...options,
      headers: { ...headers, ...(options.headers || {}) }
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Terjadi kesalahan');
    return data;
  }

  async function loadMe() {
    const data = await api('/me');
    setUser(data.user);
  }

  async function loadDashboard() {
    const res = await fetch(API + '/public/dashboard');
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Gagal memuat dashboard');
    setDashboard(data);
  }

  async function loadPrivate() {
    const fetched = await api('/items');
    setItems(fetched.filter(isDisplayGame).slice(0, 1));
  }

  useEffect(() => {
    if (!session?.access_token) {
      setUser(null);
      return;
    }

    loadMe().catch(err => setMessage(err.message));
  }, [session?.access_token]);

  useEffect(() => {
    loadPrivate().catch(() => {});
    if (user?.role === 'admin') {
      loadAdminProducts().catch(() => {});
    }
  }, [session?.access_token, user?.role]);

  useEffect(() => {
    loadDashboard().catch(() => {});

    const stream = new EventSource(API + '/public/live');
    stream.addEventListener('dashboard', (event) => {
      try {
        const next = JSON.parse(event.data);
        setDashboard(next);
      } catch (err) {
        console.error('Invalid dashboard stream payload', err);
      }
    });

    stream.onerror = () => {};

    return () => {
      stream.close();
    };
  }, []);

  useEffect(() => {
    if (!HOME_CATEGORIES.includes(selectedCategory)) {
      setSelectedCategory('Semua');
    }
  }, [selectedCategory]);

  const featuredItems = useMemo(() => {
    const fallback = {
      id: 'ymir-fallback',
      game: DISPLAY_GAME,
      title: '1050 Diamond',
      description: 'Top up diamond resmi Lagend of Ymir, aman dan cepat.',
      price: 165000,
      category: 'Koin Game',
      badge: 'Official'
    };

    const gameItems = (dashboard.items || []).filter(isDisplayGame);
    const chosen = selectedCategory === 'Semua'
      ? gameItems.slice(0, 1)
      : gameItems.filter(item => item.game === selectedCategory || item.title === selectedCategory).slice(0, 1);

    // Ubah judul produk jika ditemukan 1k Diamond
    if (chosen.length && chosen[0].title === '1k Diamond') {
      chosen[0] = { ...chosen[0], title: '1050 Diamond' };
    }
    return chosen.length ? chosen : [fallback];
  }, [dashboard.items, selectedCategory]);

  async function submitAuth(e) {
    e.preventDefault();
    setMessage('');

    const email = form.identity.trim().toLowerCase();
    if (!email || !form.password || (authMode === 'register' && !form.name)) {
      setMessage('Nama, email, dan password wajib diisi.');
      return;
    }

    try {
      if (authMode === 'register') {
        const { error } = await supabase.auth.signUp({
          email,
          password: form.password,
          options: {
            data: { name: form.name },
            emailRedirectTo: `${window.location.origin}/auth`
          }
        });

        if (error) throw error;
        setForm({ name: '', identity: email, password: '' });
        setAuthMode('login');
        setMessage('Registrasi berhasil. Cek email untuk verifikasi sebelum login.');
        return;
      }

      // Try custom login endpoint first (handles admin email bypass)
      try {
        const customLoginResponse = await fetch(`${API_URL}/auth/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password: form.password })
        });

        if (customLoginResponse.ok) {
          const customData = await customLoginResponse.json();
          if (customData.session) {
            // Set session in Supabase
            await supabase.auth.setSession(customData.session);
            setMessage('Login berhasil.');
            navigate('/');
            return;
          }
        }
      } catch (customErr) {
        console.log('Custom login endpoint failed, trying standard Supabase auth');
      }

      // Fall back to standard Supabase login
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password: form.password
      });

      if (error) throw error;
      if (!data?.session) {
        setMessage('Email belum diverifikasi. Silakan cek inbox.');
        return;
      }

      setMessage('Login berhasil.');
      navigate('/');
    } catch (err) {
      const text = err?.message || 'Terjadi kesalahan';
      if (text.toLowerCase().includes('email not confirmed')) {
        setMessage('Email belum diverifikasi. Silakan cek inbox.');
      } else {
        setMessage(text);
      }
    }
  }

  async function buy(item) {
    if (!session) {
      setMessage('Masuk dulu untuk membeli item.');
      setAuthMode('login');
      navigate('/auth');
      return;
    }

    if (!MIDTRANS_CLIENT_KEY) {
      setMessage('Payment gateway belum dikonfigurasi. Hubungi admin.');
      return;
    }

    try {
      setMessage('Memproses pembayaran...');

      // Load Midtrans Snap script
      await loadMidtransScript();

      // Get payment token from server
      const response = await api('/payment/token', {
        method: 'POST',
        body: JSON.stringify({ item_id: item.id, quantity: 1 })
      });

      // Open Midtrans Snap payment popup
      window.snap.pay(response.token, {
        onSuccess: function(result) {
          setMessage('Pembayaran berhasil! Status: ' + (result.transaction_status || 'success'));
          navigate('/orders?status=success');
          loadPrivate();
        },
        onPending: function(result) {
          setMessage('Pembayaran pending. Silakan selesaikan pembayaran.');
          navigate('/orders?status=pending');
        },
        onError: function(result) {
          setMessage('Pembayaran gagal: ' + (result.status_message || 'Unknown error'));
          navigate('/orders?status=error');
        },
        onClose: function() {
          setMessage('Anda menutup popup pembayaran tanpa menyelesaikan transaksi.');
        }
      });
    } catch (err) {
      setMessage('Gagal memproses pembayaran: ' + err.message);
    }
  }

  // Function to add item to cart and optionally checkout
  async function addToCartAndCheckout(item, quantity = 1) {
    if (!session) {
      setMessage('Masuk dulu untuk membeli item.');
      setAuthMode('login');
      navigate('/auth');
      return;
    }

    if (!MIDTRANS_CLIENT_KEY) {
      setMessage('Payment gateway belum dikonfigurasi. Hubungi admin.');
      return;
    }

    try {
      setMessage('Memproses pembayaran...');

      // Load Midtrans Snap script
      await loadMidtransScript();

      // Get payment token from server
      const response = await api('/payment/token', {
        method: 'POST',
        body: JSON.stringify({ item_id: item.id, quantity: quantity })
      });

      // Open Midtrans Snap payment popup
      window.snap.pay(response.token, {
        onSuccess: function(result) {
          setMessage('Pembayaran berhasil! Status: ' + (result.transaction_status || 'success'));
          clearCart(); // Clear cart after successful payment
          navigate('/orders?status=success');
          loadPrivate();
        },
        onPending: function(result) {
          setMessage('Pembayaran pending. Silakan selesaikan pembayaran.');
          navigate('/orders?status=pending');
        },
        onError: function(result) {
          setMessage('Pembayaran gagal: ' + (result.status_message || 'Unknown error'));
          navigate('/orders?status=error');
        },
        onClose: function() {
          setMessage('Anda menutup popup pembayaran tanpa menyelesaikan transaksi.');
        }
      });
    } catch (err) {
      setMessage('Gagal memproses pembayaran: ' + err.message);
    }
  }

  async function submitSell(e) {
    e.preventDefault();
    if (!session) {
      setMessage('Login dulu untuk menjual.');
      setAuthMode('login');
      navigate('/auth');
      return;
    }

    try {
      const data = await api('/orders/sell', {
        method: 'POST',
        body: JSON.stringify({ ...sell, asking_price: Number(sell.asking_price) })
      });
      setMessage(data.message);
      setSell({ title: '', game: '', description: '', asking_price: '' });
      loadPrivate();
    } catch (err) {
      setMessage(err.message);
    }
  }

  async function logout() {
    await supabase.auth.signOut();
    setSession(null);
    setUser(null);
    setMessage('Anda sudah logout.');
  }

  function handleSearch(e) {
    e?.preventDefault();
    if (!searchInput.trim()) {
      setMessage('Masukkan nama game atau produk untuk dicari');
      return;
    }

    // Search for product by title or game name
    const searchLower = searchInput.toLowerCase();
    const foundItem = dashboard.items?.find(item =>
      item.title.toLowerCase().includes(searchLower) ||
      item.game.toLowerCase().includes(searchLower) ||
      item.description.toLowerCase().includes(searchLower)
    );

    if (foundItem) {
      setSearchInput('');
      // Navigate to product detail page if available, or show the product
      setMessage(`Ditemukan: ${foundItem.title}`);
      setSelectedCategory(foundItem.game || 'Semua');
    } else {
      setMessage(`Produk "${searchInput}" tidak ditemukan`);
      setSearchInput('');
    }
  }

  async function loadAdminProducts() {
    if (user?.role !== 'admin') return;
    try {
      const fetched = await api('/items');
      setAdminProducts(fetched);
    } catch (err) {
      setMessage(err.message);
    }
  }

  async function submitAdminProduct(e) {
    e.preventDefault();
    if (!authToken || user?.role !== 'admin') {
      setMessage('Hanya admin yang bisa menambah produk');
      return;
    }

    try {
      const formData = new FormData();
      formData.append('title', productForm.title);
      formData.append('game', productForm.game);
      formData.append('description', productForm.description);
      formData.append('price', Number(productForm.price));
      formData.append('stock', Number(productForm.stock));
      formData.append('category', productForm.category || productForm.game);
      formData.append('badge', productForm.badge || 'Popular');

      const res = await fetch(API + '/admin/items', {
        method: 'POST',
        headers: { 
          Authorization: `Bearer ${authToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          title: productForm.title,
          game: productForm.game,
          description: productForm.description,
          price: Number(productForm.price),
          stock: Number(productForm.stock),
          category: productForm.category || productForm.game,
          badge: productForm.badge || 'Popular'
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Gagal menambah produk');

      setMessage('Produk berhasil ditambahkan');
      setProductForm({ title: '', game: '', description: '', price: '', stock: '', category: '', badge: '' });
      loadAdminProducts();
      loadDashboard();
    } catch (err) {
      setMessage(err.message);
    }
  }

  async function deleteAdminProduct(itemId) {
    if (!authToken || user?.role !== 'admin') {
      setMessage('Hanya admin yang bisa menghapus produk');
      return;
    }

    try {
      const res = await fetch(API + '/admin/items/' + itemId, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${authToken}` }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Gagal menghapus produk');

      setMessage('Produk berhasil dihapus');
      loadAdminProducts();
      loadDashboard();
    } catch (err) {
      setMessage(err.message);
    }
  }

  const stats = dashboard.stats || {};

  if (route === 'auth' && !session) {
    return (
      <div className="auth-page">
        <div className="auth-blue" />
        <section className="auth-shell">
          <button className="back-home" onClick={() => navigate('/')}>Kembali ke Beranda</button>
          <h2>{authMode === 'login' ? 'Selamat datang kembali!' : 'Daftar akun baru'}</h2>

          {message && <div className="alert auth-alert">{message}</div>}

          <div className="tabs auth-tabs">
            <button className={authMode === 'login' ? 'active' : ''} onClick={() => setAuthMode('login')}>Masuk</button>
            <button className={authMode === 'register' ? 'active' : ''} onClick={() => setAuthMode('register')}>Daftar</button>
          </div>

          <form className="auth-form" onSubmit={submitAuth}>
            {authMode === 'register' && (
              <input
                placeholder="Nama lengkap"
                value={form.name}
                onChange={e => setForm({ ...form, name: e.target.value })}
              />
            )}

            <input
              placeholder="Email aktif"
              value={form.identity}
              onChange={e => setForm({ ...form, identity: e.target.value })}
            />

            {authMode === 'register' && (
              <small className="otp-hint">Link verifikasi akan dikirim ke email yang didaftarkan.</small>
            )}

            <input
              type="password"
              placeholder="Password"
              value={form.password}
              onChange={e => setForm({ ...form, password: e.target.value })}
            />

            <button className="auth-submit">{authMode === 'login' ? 'Masuk' : 'Buat Akun'}</button>
          </form>

          <p className="auth-meta">
            {authMode === 'login' ? 'Belum punya akun? ' : 'Sudah punya akun? '}
            <button className="link-button" onClick={() => setAuthMode(authMode === 'login' ? 'register' : 'login')}>
              {authMode === 'login' ? 'Daftar sekarang' : 'Masuk di sini'}
            </button>
          </p>
        </section>
      </div>
    );
  }

  if (route === 'admin' && user?.role === 'admin') {
    return (
      <AdminPage
        session={session}
        user={user}
        authToken={authToken}
        API={API}
        navigate={navigate}
        money={money}
        setMessage={setMessage}
        loadAdminProducts={loadAdminProducts}
        adminProducts={adminProducts}
      />
    );
  }

  return (
    <div>
      <header className="market-hero">
        <div className="market-nav">
          <div className="brand-main">
            <img className="brand-logo" src={logoGameTrust} alt="GameTrust" />
            GameTrust
          </div>

          <nav className="menu-scroll" aria-label="Kategori">
            {HOME_CATEGORIES.map(category => (
              <button
                key={category}
                className={selectedCategory === category ? 'menu-item active' : 'menu-item'}
                onClick={() => setSelectedCategory(category)}
              >
                {category === DISPLAY_GAME ? DISPLAY_GAME_LABEL : category}
              </button>
            ))}
          </nav>

          <div className="nav-right">
            <button className={mode === 'buy' ? 'pill active' : 'pill'} onClick={() => setMode('buy')}>Membeli</button>
            <button className={mode === 'sell' ? 'pill active' : 'pill'} onClick={() => setMode('sell')}>Menjual</button>

            {/* Cart Icon */}
            <button className="cart-btn" onClick={() => navigate('/cart')} title="Keranjang Belanja">
              <img src={CART_ICON_IMAGE} alt="Cart" style={{ width: '24px', height: '24px', verticalAlign: 'middle' }} />
              {cartCount > 0 && (
                <span className="cart-badge">{cartCount > 99 ? '99+' : cartCount}</span>
              )}
            </button>

            {user ? (
              <>
                <button className="pill" onClick={() => navigate('/orders')}>Pesanan Saya</button>
                <button className="pill" onClick={() => navigate('/profile')}>Profil</button>
                {user.role === 'admin' && (
                  <button className="pill" onClick={() => navigate('/admin')} style={{ background: '#ffd700', color: '#1d54d8' }}>Admin Panel</button>
                )}
                <div className="identity">{user.name} ({user.role}) <button className="logout-btn" onClick={logout}>Logout</button></div>
              </>
            ) : (
              <button className="auth-btn" onClick={() => { setAuthMode('login'); navigate('/auth'); }}>Masuk / Daftar</button>
            )}
          </div>
        </div>

        <section className="hero-board">
          <div className="hero-left">
            <h1>Tempat Gamer Jual & Beli dengan Aman</h1>
            <div className="search-shell">
              <input
                placeholder="Cari Game, Diamond...."
                value={searchInput}
                onChange={e => setSearchInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleSearch()}
              />
              <button type="button" onClick={handleSearch}>Cari</button>
            </div>
            <div className="meta-row">
              <span>{number(stats.totalTransactions)} transaksi</span>
            </div>
          </div>

          <div className="hero-right">
            <div className="hero-logo-stack">
              <img className="hero-logo" src={logoGameTrust} alt="GameTrust" />
              <p className="hero-caption">Harga bisa berubah tergantung supply & demand</p>
            </div>
          </div>
        </section>
      </header>

      <main className="wrap">
        {message && <div className="alert">{message}</div>}

        <section className="stats-grid">
          <article className="stat-card">
            <small>User Terdaftar</small>
            <strong>{number(stats.totalUsers)}</strong>
          </article>
          <article className="stat-card">
            <small>Total Transaksi</small>
            <strong>{number(stats.totalTransactions)}</strong>
          </article>
          <article className="stat-card">
            <small>Penjualan</small>
            <strong>{number(stats.totalSellRequests)}</strong>
          </article>
          <article className="stat-card">
            <small>Pembelian</small>
            <strong>{number(stats.totalBuyOrders)}</strong>
          </article>
        </section>

        <section className="showcase-card">
          <div className="showcase-head">
            <h2>Game Populer di Dashboard</h2>
          </div>

          <div className="game-grid">
            {featuredItems.map((item, index) => (
              <article className="game-item" key={item.id || index}>
                <div className="product-media">
                  <img src={DISPLAY_PRODUCT_IMAGE} alt="Legend Of Ymir" loading="lazy" />
                </div>
                <span className="product-category">KOIN GAME</span>
                <h3>{item.title}</h3>
                <p className="product-game">{DISPLAY_GAME_LABEL}</p>
                <strong className="product-price"><span className="price-rp">Rp</span> {number(item.price)}</strong>
                <span className="product-stats">
                  <span className="sold-meta"><img src={CART_ICON_IMAGE} alt="" aria-hidden="true" />Terjual: {number(item.soldCount || stats.totalBuyOrders || 0)}</span>
                  <span className="rating-meta"><span className="rating-star" aria-hidden="true">★</span> Rating: {(item.avgRating || 5).toFixed(1)} / 5</span>
                </span>
                <div style={{ display: 'flex', gap: '8px', marginTop: '8px' }}>
                  <button
                    className="product-view"
                    onClick={() => navigate(`/product/${item.id}`)}
                  >
                    Lihat Detail
                  </button>
                  <button
                    className="product-view"
                    style={{ background: '#ff9800' }}
                    onClick={() => { addToCart(item, 1); setMessage('Ditambahkan ke keranjang!'); }}
                  >
                    + Keranjang
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>

        {!user && (
          <section className="card cta-auth">
            <h2>Mau mulai transaksi?</h2>
            <p>Masuk atau daftar dulu untuk membeli dan menjual item game.</p>
            <button onClick={() => { setAuthMode('login'); navigate('/auth'); }}>Masuk / Daftar</button>
          </section>
        )}

        {user && (
          <section className="card">
            {mode === 'buy' && (
              <div className="trade-grid">
                {items.map((item, index) => (
                  <article className={`trade-item ${toneFromIndex(index)}`} key={item.id}>
                    <span className="item-badge">{item.badge || 'Popular'}</span>
                    <h3>{item.title}</h3>
                    <p className="muted">{item.game}</p>
                    <p>{item.description}</p>
                    <div className="price">{money(item.price)}</div>
                    <p>Stok: {item.stock}</p>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button disabled={item.stock < 1} onClick={() => buy(item)}>Beli Sekarang</button>
                      <button
                        disabled={item.stock < 1}
                        onClick={() => { addToCart(item, 1); setMessage('Ditambahkan ke keranjang!'); }}
                        style={{ background: '#ff9800' }}
                      >
                        + Keranjang
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}

            {mode === 'sell' && (
              <form className="sell-form" onSubmit={submitSell}>
                <h2>Ajukan Jual Barang ke Admin</h2>
                <input placeholder="Nama barang / item" value={sell.title} onChange={e => setSell({ ...sell, title: e.target.value })} />
                <input placeholder="Nama game" value={sell.game} onChange={e => setSell({ ...sell, game: e.target.value })} />
                <textarea placeholder="Deskripsi barang" value={sell.description} onChange={e => setSell({ ...sell, description: e.target.value })} />
                <input placeholder="Harga yang diminta" type="number" value={sell.asking_price} onChange={e => setSell({ ...sell, asking_price: e.target.value })} />
                <button>Kirim Request Jual</button>
              </form>
            )}
          </section>
        )}
      </main>

      {/* Cart Page */}
      {window.location.pathname === '/cart' && (
        <main className="wrap">
          <div className="card">
            <button className="back-home" onClick={() => navigate('/')}>Kembali ke Beranda</button>
            <h2>Keranjang Belanja ({cartCount} item)</h2>

            {cart.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '40px' }}>
                <p>Keranjang belanja kosong</p>
                <button onClick={() => navigate('/')}>Mulai Belanja</button>
              </div>
            ) : (
              <>
                <div className="cart-items">
                  {cart.map(item => (
                    <div key={item.id} className="cart-item" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px', borderBottom: '1px solid #eee' }}>
                      <div>
                        <h4 style={{ margin: '0 0 4px 0' }}>{item.title}</h4>
                        <p style={{ margin: 0, color: '#666' }}>{item.game}</p>
                        <p style={{ margin: '4px 0 0 0', fontWeight: 'bold' }}>{money(item.price)}</p>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <button onClick={() => updateQuantity(item.id, item.quantity - 1)} style={{ padding: '4px 8px' }}>-</button>
                        <span>{item.quantity}</span>
                        <button onClick={() => updateQuantity(item.id, item.quantity + 1)} style={{ padding: '4px 8px' }}>+</button>
                        <button onClick={() => removeFromCart(item.id)} style={{ padding: '4px 8px', background: '#ff4444', color: '#fff', border: 'none', borderRadius: '4px' }}>Hapus</button>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="cart-summary" style={{ marginTop: '20px', padding: '20px', background: '#f5f5f5', borderRadius: '8px' }}>
                  <h3>Ringkasan Belanja</h3>
                  <div style={{ display: 'flex', justifyContent: 'space-between', margin: '8px 0' }}>
                    <span>Total ({cartCount} item)</span>
                    <strong>{money(cartTotal)}</strong>
                  </div>
                  <button
                    onClick={async () => {
                      if (!session) {
                        setMessage('Masuk dulu untuk checkout');
                        navigate('/auth');
                        return;
                      }
                      // Process each item in cart
                      for (const item of cart) {
                        await addToCartAndCheckout(item, item.quantity);
                      }
                    }}
                    style={{ width: '100%', padding: '12px', background: '#1d54d8', color: '#fff', border: 'none', borderRadius: '8px', fontSize: '16px', fontWeight: 'bold' }}
                  >
                    Checkout ({money(cartTotal)})
                  </button>
                </div>
              </>
            )}
          </div>
        </main>
      )}

      {/* Product Detail Page */}
      {window.location.pathname.startsWith('/product/') && (
        <ProductDetail
          itemId={window.location.pathname.split('/')[2]}
          onBack={() => navigate('/')}
          addToCart={addToCart}
          buy={buy}
          api={API}
          authToken={authToken}
          session={session}
          navigate={navigate}
          money={money}
          number={number}
          setMessage={setMessage}
        />
      )}

      {/* Orders Page */}
      {window.location.pathname === '/orders' && (
        <OrdersPage
          session={session}
          authToken={authToken}
          API={API}
          navigate={navigate}
          money={money}
          setMessage={setMessage}
        />
      )}

      {/* Profile Page */}
      {window.location.pathname === '/profile' && (
        <ProfilePage
          session={session}
          authToken={authToken}
          API={API}
          navigate={navigate}
          setMessage={setMessage}
          supabase={supabase}
        />
      )}

      <footer className="site-footer">
        <div className="footer-grid">
          <div className="footer-brand">
            <div className="footer-logo">
              <img src={logoGameTrust} alt="GameTrust" />
              <span>GameTrust</span>
            </div>
            <p className="footer-desc">Tempat Gamer Jual & Beli dengan Aman</p>
          </div>

          <div className="footer-column">
            <h4>Panduan</h4>
            <ul className="footer-links">
              <li><button type="button" className="footer-link">Cara Beli</button></li>
              <li><button type="button" className="footer-link">Cara Jual</button></li>
            </ul>
          </div>

          <div className="footer-column">
            <h4>Bantuan</h4>
            <ul className="footer-links">
              <li><button type="button" className="footer-link">Pusat Bantuan</button></li>
              <li><button type="button" className="footer-link">Hubungi Kami</button></li>
              <li><button type="button" className="footer-link">Email Support</button></li>
            </ul>
          </div>

          <div className="footer-column">
            <h4>Legal</h4>
            <ul className="footer-links">
              <li><button type="button" className="footer-link">Syarat & Ketentuan</button></li>
              <li><button type="button" className="footer-link">Kebijakan Privasi</button></li>
            </ul>
          </div>

          <div className="footer-column">
            <h4>Sosial Media</h4>
            <div className="footer-social">
              <img src={logoYoutube} alt="YouTube" />
              <img src={logoFacebook} alt="Facebook" />
              <img src={logoInstagram} alt="Instagram" />
              <img src={logoTiktok} alt="TikTok" />
              <img src={logoDiscord} alt="Discord" />
            </div>
          </div>

          <div className="footer-column">
            <h4>Metode Pembayaran</h4>
            <div className="footer-payments">
              <img src={logoDana} alt="DANA" />
              <img src={logoGopay} alt="GoPay" />
              <img src={logoBca} alt="BCA" />
            </div>
          </div>
        </div>

        <div className="footer-bottom">© GameTrust.</div>
      </footer>
    </div>
  );
}

createRoot(document.getElementById('root')).render(
  <CartProvider>
    <App />
  </CartProvider>
);
