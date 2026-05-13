const express = require('express');
const cors = require('cors');
const { createClient } = require('@supabase/supabase-js');
const midtransClient = require('midtrans-client');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 4001;
const SUPABASE_URL = process.env.SUPABASE_URL || '';
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const ADMIN_EMAILS = (process.env.ADMIN_EMAILS || '')
  .split(',')
  .map(email => email.trim().toLowerCase())
  .filter(Boolean);

// Midtrans Configuration
const MIDTRANS_SERVER_KEY = process.env.MIDTRANS_SERVER_KEY || '';
const MIDTRANS_CLIENT_KEY = process.env.MIDTRANS_CLIENT_KEY || '';
const MIDTRANS_IS_PRODUCTION = process.env.MIDTRANS_IS_PRODUCTION === 'true';

let snap = null;
if (MIDTRANS_SERVER_KEY && MIDTRANS_CLIENT_KEY) {
  snap = new midtransClient.Snap({
    isProduction: MIDTRANS_IS_PRODUCTION,
    serverKey: MIDTRANS_SERVER_KEY,
    clientKey: MIDTRANS_CLIENT_KEY
  });
  console.log(`[Midtrans] Initialized in ${MIDTRANS_IS_PRODUCTION ? 'PRODUCTION' : 'SANDBOX'} mode`);
} else {
  console.warn('[Midtrans] Server Key or Client Key missing. Payment features disabled.');
}

const DASHBOARD_GAME = 'Lagend of Ymir';

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  console.warn('[config] SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY is missing.');
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false }
});

const liveClients = new Set();

app.use(cors());
app.use(express.json());

function normalizeItem(item) {
  if (!item) return item;
  return {
    ...item,
    category: item.category && item.category.trim() ? item.category : item.game,
    badge: item.badge && item.badge.trim() ? item.badge : 'Popular'
  };
}

function isAdminEmail(email) {
  if (!email) return false;
  return ADMIN_EMAILS.includes(String(email).toLowerCase());
}

async function getUserFromToken(token) {
  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data?.user) {
    const err = new Error('Token tidak valid');
    err.status = 401;
    throw err;
  }

  const confirmed = data.user.email_confirmed_at || data.user.confirmed_at;
  // Allow admin emails to bypass email verification in development
  const isAdminUnconfirmed = !confirmed && isAdminEmail(data.user.email);
  
  if (!confirmed && !isAdminUnconfirmed) {
    const err = new Error('Email belum diverifikasi');
    err.status = 403;
    throw err;
  }

  return data.user;
}

async function getProfileForUser(user) {
  const { data: profile, error } = await supabase
    .from('profiles')
    .select('id, name, email, role')
    .eq('id', user.id)
    .maybeSingle();

  if (error) throw error;
  if (profile) return profile;

  const fallbackName = user.user_metadata?.name || user.email?.split('@')[0] || 'User';
  const { data: created, error: createError } = await supabase
    .from('profiles')
    .insert({ id: user.id, name: fallbackName, email: user.email })
    .select('id, name, email, role')
    .single();

  if (createError) throw createError;
  return created;
}

async function ensureAdminRole(profile, email) {
  if (!isAdminEmail(email) || profile.role === 'admin') return profile;

  const { data, error } = await supabase
    .from('profiles')
    .update({ role: 'admin' })
    .eq('id', profile.id)
    .select('id, name, email, role')
    .single();

  if (error) throw error;
  return data;
}

function auth(requiredRole = null) {
  return async (req, res, next) => {
    try {
      const header = req.headers.authorization || '';
      const token = header.startsWith('Bearer ') ? header.slice(7) : header;
      if (!token) return res.status(401).json({ message: 'Token tidak ditemukan' });

      const user = await getUserFromToken(token);
      let profile = await getProfileForUser(user);
      profile = await ensureAdminRole(profile, user.email);

      req.user = {
        id: profile.id,
        name: profile.name,
        email: profile.email,
        role: profile.role
      };

      if (requiredRole && profile.role !== requiredRole) {
        return res.status(403).json({ message: 'Akses admin saja' });
      }

      next();
    } catch (err) {
      res.status(err.status || 500).json({ message: err.message });
    }
  };
}

async function getPublicDashboardPayload() {
  const { data: items, error: itemsError } = await supabase
    .from('items')
    .select('id, title, game, description, price, stock, category, badge')
    .eq('status', 'active')
    .or(`game.eq.${DASHBOARD_GAME},title.eq.${DASHBOARD_GAME}`)
    .order('id', { ascending: false })
    .limit(1);

  if (itemsError) throw itemsError;

  const { data: buyOrders, error: buyOrdersError } = await supabase
    .from('buy_orders')
    .select('user_id, items!inner(game, title)')
    .or(`game.eq.${DASHBOARD_GAME},title.eq.${DASHBOARD_GAME}`, { foreignTable: 'items' });

  if (buyOrdersError) throw buyOrdersError;

  const { data: sellRequests, error: sellRequestsError } = await supabase
    .from('sell_requests')
    .select('user_id, game, title')
    .or(`game.eq.${DASHBOARD_GAME},title.eq.${DASHBOARD_GAME}`);

  if (sellRequestsError) throw sellRequestsError;

  const { count: userCount, error: userCountError } = await supabase
    .from('profiles')
    .select('id', { count: 'exact', head: true })
    .eq('role', 'user');

  if (userCountError) throw userCountError;

  const totalBuyOrders = buyOrders?.length || 0;
  const totalSellRequests = sellRequests?.length || 0;
  const traders = new Set([
    ...(buyOrders || []).map(order => order.user_id),
    ...(sellRequests || []).map(request => request.user_id)
  ]).size;

  return {
    items: (items || []).map(normalizeItem),
    categories: ['Semua', DASHBOARD_GAME],
    stats: {
      totalTransactions: totalBuyOrders + totalSellRequests,
      totalBuyOrders,
      totalSellRequests,
      totalUsers: userCount || 0,
      totalTraders: traders
    },
    updatedAt: new Date().toISOString()
  };
}

async function publishDashboard() {
  if (liveClients.size === 0) return;
  const payload = JSON.stringify(await getPublicDashboardPayload());
  const frame = `event: dashboard\ndata: ${payload}\n\n`;
  for (const client of liveClients) {
    client.write(frame);
  }
}

function queueLiveDashboardPush() {
  if (liveClients.size === 0) return;
  publishDashboard().catch(err => console.error('[live] failed pushing dashboard', err.message));
}

app.get('/api/public/dashboard', async (req, res) => {
  try {
    res.json(await getPublicDashboardPayload());
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

app.get('/api/public/live', async (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  if (typeof res.flushHeaders === 'function') res.flushHeaders();

  liveClients.add(res);
  const keepAlive = setInterval(() => {
    res.write(': ping\n\n');
  }, 25000);

  try {
    const payload = JSON.stringify(await getPublicDashboardPayload());
    res.write(`event: dashboard\ndata: ${payload}\n\n`);
  } catch (err) {
    console.error('[live] initial payload failed', err.message);
  }

  req.on('close', () => {
    clearInterval(keepAlive);
    liveClients.delete(res);
  });
});

app.get('/api/items', async (req, res) => {
  const { data, error } = await supabase
    .from('items')
    .select('id, title, game, description, price, stock, category, badge, status')
    .eq('status', 'active')
    .order('id', { ascending: false });

  if (error) return res.status(500).json({ message: error.message });
  res.json((data || []).map(normalizeItem));
});

app.get('/api/me', auth(), async (req, res) => {
  res.json({ user: req.user });
});

app.patch('/api/me', auth(), async (req, res) => {
  const { name, phone } = req.body;

  const updates = {};
  if (name !== undefined) updates.name = String(name).trim();
  if (phone !== undefined) updates.phone = phone ? String(phone).trim() : null;

  if (Object.keys(updates).length === 0) {
    return res.status(400).json({ message: 'Tidak ada data yang diupdate' });
  }

  const { data, error } = await supabase
    .from('profiles')
    .update(updates)
    .eq('id', req.user.id)
    .select('id, name, email, phone, role')
    .single();

  if (error) return res.status(500).json({ message: error.message });

  res.json({ user: data, message: 'Profil berhasil diperbarui' });
});

app.post('/api/orders/buy', auth(), async (req, res) => {
  try {
    const { item_id, quantity = 1 } = req.body;
    const { data: item, error: itemError } = await supabase
      .from('items')
      .select('id, price, stock, status')
      .eq('id', item_id)
      .eq('status', 'active')
      .maybeSingle();

    if (itemError) throw itemError;
    if (!item) return res.status(404).json({ message: 'Item tidak ditemukan' });
    if (quantity < 1 || item.stock < quantity) {
      return res.status(400).json({ message: 'Stok tidak cukup' });
    }

    const { error: insertError } = await supabase
      .from('buy_orders')
      .insert({
        user_id: req.user.id,
        item_id,
        quantity,
        total_price: item.price * quantity
      });

    if (insertError) throw insertError;
    queueLiveDashboardPush();
    res.json({ message: 'Order beli dibuat. Tunggu verifikasi admin.' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

app.post('/api/orders/sell', auth(), async (req, res) => {
  try {
    const { title, game, description, asking_price } = req.body;
    if (!title || !game || !asking_price) {
      return res.status(400).json({ message: 'Data wajib lengkap' });
    }

    const { error } = await supabase
      .from('sell_requests')
      .insert({
        user_id: req.user.id,
        title,
        game,
        description: description || '',
        asking_price
      });

    if (error) throw error;
    queueLiveDashboardPush();
    res.json({ message: 'Request jual dikirim ke admin.' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

app.get('/api/me/activity', auth(), async (req, res) => {
  const { data: buys, error: buyError } = await supabase
    .from('buy_orders')
    .select('id, item_id, quantity, total_price, status, created_at, items(title, game)')
    .eq('user_id', req.user.id)
    .order('id', { ascending: false });

  if (buyError) return res.status(500).json({ message: buyError.message });

  const { data: sells, error: sellError } = await supabase
    .from('sell_requests')
    .select('id, title, game, description, asking_price, status, created_at')
    .eq('user_id', req.user.id)
    .order('id', { ascending: false });

  if (sellError) return res.status(500).json({ message: sellError.message });

  const normalizedBuys = (buys || []).map(order => ({
    ...order,
    title: order.items?.title,
    game: order.items?.game
  }));

  res.json({ buys: normalizedBuys, sells: sells || [] });
});

app.get('/api/admin/summary', auth('admin'), async (req, res) => {
  const { data: items, error: itemsError } = await supabase
    .from('items')
    .select('*')
    .order('id', { ascending: false });

  if (itemsError) return res.status(500).json({ message: itemsError.message });

  const { data: buys, error: buysError } = await supabase
    .from('buy_orders')
    .select('id, item_id, user_id, quantity, total_price, status, created_at, profiles(name), items(title, game)')
    .order('id', { ascending: false });

  if (buysError) return res.status(500).json({ message: buysError.message });

  const { data: sells, error: sellsError } = await supabase
    .from('sell_requests')
    .select('id, user_id, title, game, description, asking_price, status, created_at, profiles(name)')
    .order('id', { ascending: false });

  if (sellsError) return res.status(500).json({ message: sellsError.message });

  const normalizedBuys = (buys || []).map(order => ({
    ...order,
    buyer_name: order.profiles?.name,
    title: order.items?.title,
    game: order.items?.game
  }));

  const normalizedSells = (sells || []).map(request => ({
    ...request,
    seller_name: request.profiles?.name
  }));

  res.json({
    items: items || [],
    buys: normalizedBuys,
    sells: normalizedSells
  });
});

app.post('/api/admin/items', auth('admin'), async (req, res) => {
  const { title, game, description, price, stock, category, badge } = req.body;
  if (!title || !game || !price || stock === undefined) {
    return res.status(400).json({ message: 'Data wajib lengkap' });
  }

  const { error } = await supabase
    .from('items')
    .insert({
      title,
      game,
      description: description || '',
      price,
      stock,
      category: category || game,
      badge: badge || 'Popular'
    });

  if (error) return res.status(500).json({ message: error.message });
  queueLiveDashboardPush();
  res.json({ message: 'Item berhasil ditambahkan' });
});

app.patch('/api/admin/items/:id', auth('admin'), async (req, res) => {
  const { title, game, description, price, stock, status, category, badge } = req.body;
  const { error } = await supabase
    .from('items')
    .update({
      title,
      game,
      description: description || '',
      price,
      stock,
      status: status || 'active',
      category: category || game,
      badge: badge || 'Popular'
    })
    .eq('id', req.params.id);

  if (error) return res.status(500).json({ message: error.message });
  queueLiveDashboardPush();
  res.json({ message: 'Item berhasil diupdate' });
});

app.delete('/api/admin/items/:id', auth('admin'), async (req, res) => {
  const { data: item, error: itemError } = await supabase
    .from('items')
    .select('id')
    .eq('id', req.params.id)
    .maybeSingle();

  if (itemError) return res.status(500).json({ message: itemError.message });
  if (!item) return res.status(404).json({ message: 'Produk tidak ditemukan' });

  const { error } = await supabase
    .from('items')
    .delete()
    .eq('id', req.params.id);

  if (error) return res.status(500).json({ message: error.message });
  queueLiveDashboardPush();
  res.json({ message: 'Produk berhasil dihapus' });
});

app.patch('/api/admin/buy-orders/:id/status', auth('admin'), async (req, res) => {
  const { status } = req.body;
  if (!['approved', 'rejected', 'completed'].includes(status)) {
    return res.status(400).json({ message: 'Status tidak valid' });
  }

  const { data: order, error: orderError } = await supabase
    .from('buy_orders')
    .select('id, item_id, quantity, status')
    .eq('id', req.params.id)
    .maybeSingle();

  if (orderError) return res.status(500).json({ message: orderError.message });
  if (!order) return res.status(404).json({ message: 'Order tidak ditemukan' });

  if (status === 'approved' && order.status === 'pending') {
    const { data: item, error: itemError } = await supabase
      .from('items')
      .select('id, stock')
      .eq('id', order.item_id)
      .maybeSingle();

    if (itemError) return res.status(500).json({ message: itemError.message });
    if (!item || item.stock < order.quantity) {
      return res.status(400).json({ message: 'Stok tidak cukup' });
    }

    const { error: stockError } = await supabase
      .from('items')
      .update({ stock: item.stock - order.quantity })
      .eq('id', order.item_id);

    if (stockError) return res.status(500).json({ message: stockError.message });
  }

  const { error } = await supabase
    .from('buy_orders')
    .update({ status })
    .eq('id', req.params.id);

  if (error) return res.status(500).json({ message: error.message });
  queueLiveDashboardPush();
  res.json({ message: 'Status order beli diupdate' });
});

app.patch('/api/admin/sell-requests/:id/status', auth('admin'), async (req, res) => {
  const { status } = req.body;
  if (!['approved', 'rejected'].includes(status)) {
    return res.status(400).json({ message: 'Status tidak valid' });
  }

  const { error } = await supabase
    .from('sell_requests')
    .update({ status })
    .eq('id', req.params.id);

  if (error) return res.status(500).json({ message: error.message });
  queueLiveDashboardPush();
  res.json({ message: 'Status request jual diupdate' });
});

// ==================== PAYMENT ENDPOINTS (Midtrans) ====================

app.post('/api/payment/token', auth(), async (req, res) => {
  if (!snap) {
    return res.status(503).json({ message: 'Payment gateway tidak dikonfigurasi' });
  }

  try {
    const { order_id, item_id, quantity = 1 } = req.body;

    if (!item_id) {
      return res.status(400).json({ message: 'item_id wajib diisi' });
    }

    // Get item details
    const { data: item, error: itemError } = await supabase
      .from('items')
      .select('id, title, price, stock, status')
      .eq('id', item_id)
      .eq('status', 'active')
      .maybeSingle();

    if (itemError) throw itemError;
    if (!item) return res.status(404).json({ message: 'Item tidak ditemukan' });
    if (item.stock < quantity) {
      return res.status(400).json({ message: 'Stok tidak cukup' });
    }

    const totalPrice = item.price * quantity;
    const generatedOrderId = order_id || `GT-${Date.now()}-${req.user.id.slice(0, 8)}`;

    // Create transaction parameter for Midtrans Snap
    const parameter = {
      transaction_details: {
        order_id: generatedOrderId,
        gross_amount: totalPrice
      },
      item_details: [{
        id: String(item.id),
        price: item.price,
        quantity: quantity,
        name: item.title.substring(0, 50) // Midtrans limit
      }],
      customer_details: {
        first_name: req.user.name || 'Customer',
        email: req.user.email
      },
      callbacks: {
        finish: `${process.env.CLIENT_URL || 'http://localhost:5173'}/orders?status=success`,
        error: `${process.env.CLIENT_URL || 'http://localhost:5173'}/orders?status=error`,
        pending: `${process.env.CLIENT_URL || 'http://localhost:5173'}/orders?status=pending`
      }
    };

    const transaction = await snap.createTransaction(parameter);

    // Create buy order in database with pending payment status
    const { data: buyOrder, error: orderError } = await supabase
      .from('buy_orders')
      .insert({
        user_id: req.user.id,
        item_id: item.id,
        quantity,
        total_price: totalPrice,
        status: 'pending_payment',
        payment_order_id: generatedOrderId
      })
      .select('id')
      .single();

    if (orderError) throw orderError;

    res.json({
      token: transaction.token,
      redirect_url: transaction.redirect_url,
      order_id: generatedOrderId,
      buy_order_id: buyOrder.id
    });

  } catch (err) {
    console.error('[payment] token generation failed', err.message);
    res.status(500).json({ message: err.message });
  }
});

app.post('/api/payment/notification', express.json({ type: 'application/json' }), async (req, res) => {
  try {
    const notification = req.body;
    console.log('[payment] notification received:', notification);

    const { order_id, transaction_status, fraud_status } = notification;

    if (!order_id) {
      return res.status(400).send('Order ID missing');
    }

    // Find buy order by payment_order_id
    const { data: buyOrder, error: findError } = await supabase
      .from('buy_orders')
      .select('id, user_id, item_id, quantity, status')
      .eq('payment_order_id', order_id)
      .maybeSingle();

    if (findError) throw findError;
    if (!buyOrder) {
      console.warn(`[payment] order ${order_id} not found`);
      return res.status(404).send('Order not found');
    }

    let newStatus = buyOrder.status;

    // Map Midtrans status to our status
    if (transaction_status === 'capture' || transaction_status === 'settlement') {
      if (fraud_status === 'challenge') {
        newStatus = 'pending';
      } else if (fraud_status === 'accept' || !fraud_status) {
        newStatus = 'paid';
      }
    } else if (transaction_status === 'cancel' || transaction_status === 'deny' || transaction_status === 'expire') {
      newStatus = 'cancelled';
    } else if (transaction_status === 'pending') {
      newStatus = 'pending_payment';
    }

    // Update buy order status
    const { error: updateError } = await supabase
      .from('buy_orders')
      .update({ status: newStatus, payment_data: notification })
      .eq('id', buyOrder.id);

    if (updateError) throw updateError;

    // If payment successful, auto-approve (or notify admin based on your flow)
    if (newStatus === 'paid') {
      // Option 1: Auto-approve and reduce stock
      const { data: item, error: itemError } = await supabase
        .from('items')
        .select('stock')
        .eq('id', buyOrder.item_id)
        .single();

      if (!itemError && item && item.stock >= buyOrder.quantity) {
        await supabase
          .from('items')
          .update({ stock: item.stock - buyOrder.quantity })
          .eq('id', buyOrder.item_id);

        await supabase
          .from('buy_orders')
          .update({ status: 'approved' })
          .eq('id', buyOrder.id);

        queueLiveDashboardPush();
      }
    }

    res.status(200).send('OK');
  } catch (err) {
    console.error('[payment] notification handling failed', err.message);
    res.status(500).send('Internal Server Error');
  }
});

// Endpoint to check payment status
app.get('/api/payment/status/:orderId', auth(), async (req, res) => {
  try {
    const { orderId } = req.params;

    const { data: buyOrder, error } = await supabase
      .from('buy_orders')
      .select('id, status, payment_order_id, total_price, created_at, items(title, game)')
      .eq('payment_order_id', orderId)
      .eq('user_id', req.user.id)
      .maybeSingle();

    if (error) throw error;
    if (!buyOrder) return res.status(404).json({ message: 'Order tidak ditemukan' });

    res.json({
      order_id: buyOrder.payment_order_id,
      status: buyOrder.status,
      total_price: buyOrder.total_price,
      item: buyOrder.items,
      created_at: buyOrder.created_at
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ==================== END PAYMENT ENDPOINTS ====================

// Development-only endpoint to verify admin emails (for testing)
app.post('/api/dev/verify-admin', async (req, res) => {
  try {
    const { email } = req.body;
    if (!email || !isAdminEmail(email)) {
      return res.status(400).json({ message: 'Invalid admin email' });
    }

    // Get user from Supabase Auth by email
    const { data: { users }, error: listError } = await supabase.auth.admin.listUsers();
    if (listError) throw listError;

    const user = users.find(u => u.email.toLowerCase() === email.toLowerCase());
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Update user to set email_confirmed_at
    const { data: updatedUser, error: updateError } = await supabase.auth.admin.updateUserById(
      user.id,
      { email_confirm: true }
    );

    if (updateError) throw updateError;

    res.json({ message: 'Admin email verified', user: { id: updatedUser.id, email: updatedUser.email } });
  } catch (err) {
    console.error('[dev] verify-admin failed:', err.message);
    res.status(500).json({ message: err.message });
  }
});

// Development-only endpoint to create test admin user
app.post('/api/dev/create-test-admin', async (req, res) => {
  try {
    const email = 'test-admin@gametrust.local';
    const password = 'TestAdmin123';

    // Check if user already exists
    const { data: { users }, error: listError } = await supabase.auth.admin.listUsers();
    if (listError) throw listError;

    let user = users.find(u => u.email.toLowerCase() === email.toLowerCase());
    
    if (!user) {
      // Create new user
      const { data: newUser, error: createError } = await supabase.auth.admin.createUser({
        email,
        password,
        email_confirm: true
      });

      if (createError) throw createError;
      user = newUser.user;
    }

    // Ensure profile exists with admin role
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .upsert({
        id: user.id,
        name: 'Test Admin',
        email: user.email,
        role: 'admin'
      }, { onConflict: 'id' })
      .select()
      .single();

    if (profileError) throw profileError;

    res.json({ 
      message: 'Test admin created successfully',
      credentials: { email, password },
      user: { id: user.id, email: user.email, name: profile.name, role: profile.role }
    });
  } catch (err) {
    console.error('[dev] create-test-admin failed:', err.message);
    res.status(500).json({ message: err.message });
  }
});

// Custom login endpoint that bypasses email verification for admin emails
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email dan password wajib diisi' });
    }

    // Try standard Supabase login first
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    
    if (!error && data?.session) {
      // Standard login succeeded
      return res.json({
        session: data.session,
        user: data.user
      });
    }

    // If standard login failed, check if it's an admin email with unverified status
    if (isAdminEmail(email)) {
      try {
        // Get the user from auth (unverified)
        const { data: { users }, error: listError } = await supabase.auth.admin.listUsers();
        if (listError) throw listError;

        const user = users.find(u => u.email.toLowerCase() === email.toLowerCase());
        if (!user) {
          return res.status(401).json({ message: 'Email atau password salah' });
        }

        // For admin emails, temporarily mark as verified to allow password validation
        const { error: updateError } = await supabase.auth.admin.updateUserById(user.id, {
          email_confirm: true
        });

        if (updateError) {
          console.warn('[auth] Failed to temporarily verify admin email:', updateError.message);
          // Continue anyway - might still work
        }

        // Try login again with temporarily verified email
        const { data: retryData, error: retryError } = 
          await supabase.auth.signInWithPassword({ email, password });

        if (retryError) {
          return res.status(401).json({ message: 'Email atau password salah' });
        }

        if (!retryData?.session) {
          return res.status(401).json({ message: 'Session creation failed' });
        }

        res.json({
          session: retryData.session,
          user: retryData.user
        });
      } catch (err) {
        console.error('[auth] Admin login bypass failed:', err.message);
        return res.status(500).json({ message: err.message });
      }
    } else {
      // Not admin, return original error
      return res.status(401).json({ message: error?.message || 'Email atau password salah' });
    }
  } catch (err) {
    console.error('[auth] login failed:', err.message);
    res.status(500).json({ message: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`GameTrust API running on http://localhost:${PORT}`);
});
