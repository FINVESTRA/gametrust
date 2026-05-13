import React, { useState, useEffect, useCallback } from 'react';

export default function AdminPage({ session, user, authToken, API, navigate, money, setMessage, loadAdminProducts, adminProducts }) {
  const [activeTab, setActiveTab] = useState('products');
  const [summary, setSummary] = useState({ items: [], buys: [], sells: [], users: [] });
  const [loading, setLoading] = useState(true);
  const [users, setUsers] = useState([]);
  
  // Product form state
  const [showProductForm, setShowProductForm] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [productForm, setProductForm] = useState({
    title: '', description: '', game: 'Legend Of Ymir', category: 'KOIN GAME',
    price: '', stock: '', image_url: '', status: 'active'
  });

  const loadSummary = useCallback(async () => {
    if (!session || !user || user.role !== 'admin') return;
    try {
      setLoading(true);
      const res = await fetch(`${API}/admin/summary`, {
        headers: { Authorization: `Bearer ${authToken}`, 'Content-Type': 'application/json' }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Gagal memuat data');
      setSummary(data);
    } catch (err) {
      setMessage(err.message);
    } finally {
      setLoading(false);
    }
  }, [session, user, authToken, API, setMessage]);

  const loadUsers = useCallback(async () => {
    try {
      const res = await fetch(`${API}/admin/users`, {
        headers: { Authorization: `Bearer ${authToken}`, 'Content-Type': 'application/json' }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Gagal memuat users');
      setUsers(data.users || []);
    } catch (err) {
      setMessage(err.message);
    }
  }, [authToken, API, setMessage]);

  useEffect(() => {
    if (session && user?.role === 'admin') {
      loadSummary();
      loadAdminProducts();
      loadUsers();
    } else {
      setLoading(false);
    }
  }, [session, user, loadSummary, loadAdminProducts, loadUsers]);

  if (!session || !user || user.role !== 'admin') {
    return (
      <main className="wrap">
        <div style={{ textAlign: 'center', padding: '40px' }}>
          <h2>Akses Ditolak</h2>
          <p>Anda harus login sebagai admin untuk mengakses halaman ini.</p>
          <button onClick={() => navigate('/')} style={{ padding: '10px 20px', marginTop: '20px' }}>
            Kembali ke Home
          </button>
        </div>
      </main>
    );
  }

  if (loading) {
    return (
      <main className="wrap">
        <div style={{ textAlign: 'center', padding: '40px' }}>
          <p>Memuat dashboard admin...</p>
        </div>
      </main>
    );
  }

  const handleProductInputChange = (e) => {
    const { name, value } = e.target;
    setProductForm(prev => ({ ...prev, [name]: value }));
  };

  const resetProductForm = () => {
    setProductForm({
      title: '', description: '', game: 'Legend Of Ymir', category: 'KOIN GAME',
      price: '', stock: '', image_url: '', status: 'active'
    });
    setEditingProduct(null);
    setShowProductForm(false);
  };

  const handleAddProduct = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`${API}/products`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${authToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(productForm)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Gagal menambah produk');
      setMessage('Produk berhasil ditambahkan!');
      resetProductForm();
      loadAdminProducts();
      loadSummary();
    } catch (err) {
      setMessage(err.message);
    }
  };

  const handleEditProduct = (product) => {
    setEditingProduct(product);
    setProductForm({
      title: product.title,
      description: product.description || '',
      game: product.game,
      category: product.category,
      price: product.price.toString(),
      stock: product.stock.toString(),
      image_url: product.image_url || '',
      status: product.status
    });
    setShowProductForm(true);
  };

  const handleUpdateProduct = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`${API}/products/${editingProduct.id}`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${authToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(productForm)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Gagal mengupdate produk');
      setMessage('Produk berhasil diupdate!');
      resetProductForm();
      loadAdminProducts();
    } catch (err) {
      setMessage(err.message);
    }
  };

  const handleDeleteProduct = async (productId) => {
    if (!confirm('Yakin ingin menghapus produk ini?')) return;
    try {
      const res = await fetch(`${API}/products/${productId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${authToken}` }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Gagal menghapus produk');
      setMessage('Produk berhasil dihapus!');
      loadAdminProducts();
      loadSummary();
    } catch (err) {
      setMessage(err.message);
    }
  };

  const handleUpdateOrderStatus = async (orderId, newStatus) => {
    if (!confirm(`Yakin ingin ${newStatus === 'completed' ? 'menyetujui' : 'menolak'} pesanan ini?`)) return;
    try {
      const res = await fetch(`${API}/admin/buy-orders/${orderId}/status`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${authToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Gagal mengupdate status');
      setMessage(`Pesanan berhasil ${newStatus === 'completed' ? 'disetujui' : 'ditolak'}!`);
      loadSummary();
    } catch (err) {
      setMessage(err.message);
    }
  };

  const handleUpdateSellStatus = async (sellId, newStatus) => {
    if (!confirm(`Yakin ingin ${newStatus === 'completed' ? 'menyetujui' : 'menolak'} request jual ini?`)) return;
    try {
      const res = await fetch(`${API}/admin/sell-requests/${sellId}/status`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${authToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Gagal mengupdate status');
      setMessage(`Request jual berhasil ${newStatus === 'completed' ? 'disetujui' : 'ditolak'}!`);
      loadSummary();
    } catch (err) {
      setMessage(err.message);
    }
  };

  const handleUpdateUserRole = async (userId, newRole) => {
    if (!confirm(`Yakin ingin mengubah role user ini menjadi ${newRole}?`)) return;
    try {
      const res = await fetch(`${API}/admin/users/${userId}/role`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${authToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: newRole })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Gagal mengupdate role');
      setMessage('Role user berhasil diupdate!');
      loadUsers();
    } catch (err) {
      setMessage(err.message);
    }
  };

  const handleDeleteUser = async (userId) => {
    if (!confirm('Yakin ingin menghapus user ini? Tindakan ini tidak bisa dibatalkan!')) return;
    try {
      const res = await fetch(`${API}/admin/users/${userId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${authToken}` }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Gagal menghapus user');
      setMessage('User berhasil dihapus!');
      loadUsers();
      loadSummary();
    } catch (err) {
      setMessage(err.message);
    }
  };

  const getStatusBadge = (status) => {
    const colors = {
      pending: '#ffa500',
      completed: '#28a745',
      rejected: '#dc3545',
      active: '#28a745',
      inactive: '#6c757d'
    };
    return (
      <span style={{
        padding: '4px 8px',
        borderRadius: '4px',
        fontSize: '12px',
        fontWeight: 'bold',
        color: '#fff',
        background: colors[status] || '#6c757d'
      }}>
        {status.toUpperCase()}
      </span>
    );
  };

  return (
    <main className="wrap" style={{ paddingTop: '20px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <h1 style={{ margin: 0 }}>Admin Dashboard</h1>
        <div style={{ display: 'flex', gap: '10px' }}>
          <span style={{ padding: '8px 16px', background: '#f5f5f5', borderRadius: '8px' }}>
            Saldo: Rp {money?.toLocaleString('id-ID') || 0}
          </span>
          <button onClick={() => navigate('/')} style={{ padding: '8px 16px' }}>Kembali ke Home</button>
        </div>
      </div>

      {message && <div className="alert" style={{ padding: '10px', marginBottom: '20px', background: '#d4edda', color: '#155724', borderRadius: '8px' }}>{message}</div>}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px', marginBottom: '24px' }}>
        <div className="stat-card" style={{ padding: '20px', background: '#fff', borderRadius: '12px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}>
          <small style={{ color: '#666' }}>Total Produk</small>
          <strong style={{ display: 'block', fontSize: '24px', marginTop: '8px' }}>{summary.items?.length || 0}</strong>
        </div>
        <div className="stat-card" style={{ padding: '20px', background: '#fff', borderRadius: '12px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}>
          <small style={{ color: '#666' }}>Total Pesanan Beli</small>
          <strong style={{ display: 'block', fontSize: '24px', marginTop: '8px' }}>{summary.buys?.length || 0}</strong>
        </div>
        <div className="stat-card" style={{ padding: '20px', background: '#fff', borderRadius: '12px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}>
          <small style={{ color: '#666' }}>Total Request Jual</small>
          <strong style={{ display: 'block', fontSize: '24px', marginTop: '8px' }}>{summary.sells?.length || 0}</strong>
        </div>
        <div className="stat-card" style={{ padding: '20px', background: '#fff', borderRadius: '12px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}>
          <small style={{ color: '#666' }}>Total User</small>
          <strong style={{ display: 'block', fontSize: '24px', marginTop: '8px' }}>{users.length || 0}</strong>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '12px', marginBottom: '20px', borderBottom: '2px solid #eee', paddingBottom: '12px' }}>
        {['products', 'buyOrders', 'sellRequests', 'users'].map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            style={{
              padding: '10px 20px',
              borderRadius: '8px',
              border: 'none',
              background: activeTab === tab ? '#1d54d8' : '#f5f5f5',
              color: activeTab === tab ? '#fff' : '#333',
              fontWeight: 'bold',
              cursor: 'pointer'
            }}
          >
            {tab === 'products' && `Produk (${summary.items?.length || 0})`}
            {tab === 'buyOrders' && `Pesanan Beli (${summary.buys?.length || 0})`}
            {tab === 'sellRequests' && `Request Jual (${summary.sells?.length || 0})`}
            {tab === 'users' && `User (${users.length || 0})`}
          </button>
        ))}
      </div>

      {activeTab === 'products' && (
        <section className="card" style={{ background: '#fff', padding: '20px', borderRadius: '12px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <h2 style={{ margin: 0 }}>Daftar Produk ({summary.items?.length || 0})</h2>
            <button
              onClick={() => { resetProductForm(); setShowProductForm(true); }}
              style={{ padding: '10px 20px', background: '#28a745', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer' }}
            >
              + Tambah Produk
            </button>
          </div>

          {showProductForm && (
            <form onSubmit={editingProduct ? handleUpdateProduct : handleAddProduct} style={{ marginBottom: '20px', padding: '20px', background: '#f9f9f9', borderRadius: '8px' }}>
              <h3>{editingProduct ? 'Edit Produk' : 'Tambah Produk Baru'}</h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '12px' }}>
                <input name="title" placeholder="Nama Produk" value={productForm.title} onChange={handleProductInputChange} required style={{ padding: '8px', borderRadius: '4px', border: '1px solid #ddd' }} />
                <input name="game" placeholder="Game" value={productForm.game} onChange={handleProductInputChange} required style={{ padding: '8px', borderRadius: '4px', border: '1px solid #ddd' }} />
                <input name="category" placeholder="Kategori" value={productForm.category} onChange={handleProductInputChange} required style={{ padding: '8px', borderRadius: '4px', border: '1px solid #ddd' }} />
                <input name="price" type="number" placeholder="Harga" value={productForm.price} onChange={handleProductInputChange} required style={{ padding: '8px', borderRadius: '4px', border: '1px solid #ddd' }} />
                <input name="stock" type="number" placeholder="Stok" value={productForm.stock} onChange={handleProductInputChange} required style={{ padding: '8px', borderRadius: '4px', border: '1px solid #ddd' }} />
                <input name="image_url" placeholder="URL Gambar" value={productForm.image_url} onChange={handleProductInputChange} style={{ padding: '8px', borderRadius: '4px', border: '1px solid #ddd' }} />
                <select name="status" value={productForm.status} onChange={handleProductInputChange} style={{ padding: '8px', borderRadius: '4px', border: '1px solid #ddd' }}>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>
              <textarea name="description" placeholder="Deskripsi" value={productForm.description} onChange={handleProductInputChange} style={{ width: '100%', marginTop: '12px', padding: '8px', borderRadius: '4px', border: '1px solid #ddd', minHeight: '80px' }} />
              <div style={{ marginTop: '12px', display: 'flex', gap: '10px' }}>
                <button type="submit" style={{ padding: '10px 20px', background: '#1d54d8', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer' }}>
                  {editingProduct ? 'Update' : 'Simpan'}
                </button>
                <button type="button" onClick={resetProductForm} style={{ padding: '10px 20px', background: '#6c757d', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer' }}>
                  Batal
                </button>
              </div>
            </form>
          )}

          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: '#f5f5f5' }}>
                  <th style={{ padding: '12px', textAlign: 'left', borderBottom: '2px solid #ddd' }}>Nama Produk</th>
                  <th style={{ padding: '12px', textAlign: 'left', borderBottom: '2px solid #ddd' }}>Game</th>
                  <th style={{ padding: '12px', textAlign: 'left', borderBottom: '2px solid #ddd' }}>Harga</th>
                  <th style={{ padding: '12px', textAlign: 'left', borderBottom: '2px solid #ddd' }}>Stok</th>
                  <th style={{ padding: '12px', textAlign: 'left', borderBottom: '2px solid #ddd' }}>Status</th>
                  <th style={{ padding: '12px', textAlign: 'left', borderBottom: '2px solid #ddd' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {(summary.items || []).map(product => (
                  <tr key={product.id} style={{ borderBottom: '1px solid #eee' }}>
                    <td style={{ padding: '12px' }}>{product.title}</td>
                    <td style={{ padding: '12px' }}>{product.game}</td>
                    <td style={{ padding: '12px' }}>Rp {product.price?.toLocaleString('id-ID')}</td>
                    <td style={{ padding: '12px' }}>{product.stock}</td>
                    <td style={{ padding: '12px' }}>{getStatusBadge(product.status)}</td>
                    <td style={{ padding: '12px', display: 'flex', gap: '8px' }}>
                      <button onClick={() => handleEditProduct(product)} style={{ padding: '6px 12px', background: '#ffc107', color: '#000', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>Edit</button>
                      <button onClick={() => handleDeleteProduct(product.id)} style={{ padding: '6px 12px', background: '#dc3545', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>Hapus</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {(summary.items || []).length === 0 && <p style={{ textAlign: 'center', padding: '20px', color: '#666' }}>Belum ada produk.</p>}
          </div>
        </section>
      )}

      {activeTab === 'buyOrders' && (
        <section className="card" style={{ background: '#fff', padding: '20px', borderRadius: '12px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}>
          <h2>Daftar Pesanan Beli ({summary.buys?.length || 0})</h2>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: '#f5f5f5' }}>
                  <th style={{ padding: '12px', textAlign: 'left', borderBottom: '2px solid #ddd' }}>ID</th>
                  <th style={{ padding: '12px', textAlign: 'left', borderBottom: '2px solid #ddd' }}>User</th>
                  <th style={{ padding: '12px', textAlign: 'left', borderBottom: '2px solid #ddd' }}>Produk</th>
                  <th style={{ padding: '12px', textAlign: 'left', borderBottom: '2px solid #ddd' }}>Jumlah</th>
                  <th style={{ padding: '12px', textAlign: 'left', borderBottom: '2px solid #ddd' }}>Total</th>
                  <th style={{ padding: '12px', textAlign: 'left', borderBottom: '2px solid #ddd' }}>Status</th>
                  <th style={{ padding: '12px', textAlign: 'left', borderBottom: '2px solid #ddd' }}>Tanggal</th>
                  <th style={{ padding: '12px', textAlign: 'left', borderBottom: '2px solid #ddd' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {(summary.buys || []).map(order => (
                  <tr key={order.id} style={{ borderBottom: '1px solid #eee' }}>
                    <td style={{ padding: '12px' }}>#{order.id}</td>
                    <td style={{ padding: '12px' }}>{order.user_email || 'N/A'}</td>
                    <td style={{ padding: '12px' }}>{order.item_title || 'N/A'}</td>
                    <td style={{ padding: '12px' }}>{order.quantity}</td>
                    <td style={{ padding: '12px' }}>Rp {order.total_price?.toLocaleString('id-ID')}</td>
                    <td style={{ padding: '12px' }}>{getStatusBadge(order.status)}</td>
                    <td style={{ padding: '12px' }}>{new Date(order.created_at).toLocaleDateString('id-ID')}</td>
                    <td style={{ padding: '12px', display: 'flex', gap: '8px' }}>
                      {order.status === 'pending' && (
                        <>
                          <button onClick={() => handleUpdateOrderStatus(order.id, 'completed')} style={{ padding: '6px 12px', background: '#28a745', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>Setujui</button>
                          <button onClick={() => handleUpdateOrderStatus(order.id, 'rejected')} style={{ padding: '6px 12px', background: '#dc3545', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>Tolak</button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {(summary.buys || []).length === 0 && <p style={{ textAlign: 'center', padding: '20px', color: '#666' }}>Belum ada pesanan beli.</p>}
          </div>
        </section>
      )}

      {activeTab === 'sellRequests' && (
        <section className="card" style={{ background: '#fff', padding: '20px', borderRadius: '12px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}>
          <h2>Daftar Request Jual ({summary.sells?.length || 0})</h2>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: '#f5f5f5' }}>
                  <th style={{ padding: '12px', textAlign: 'left', borderBottom: '2px solid #ddd' }}>ID</th>
                  <th style={{ padding: '12px', textAlign: 'left', borderBottom: '2px solid #ddd' }}>User</th>
                  <th style={{ padding: '12px', textAlign: 'left', borderBottom: '2px solid #ddd' }}>Produk</th>
                  <th style={{ padding: '12px', textAlign: 'left', borderBottom: '2px solid #ddd' }}>Jumlah</th>
                  <th style={{ padding: '12px', textAlign: 'left', borderBottom: '2px solid #ddd' }}>Harga</th>
                  <th style={{ padding: '12px', textAlign: 'left', borderBottom: '2px solid #ddd' }}>Status</th>
                  <th style={{ padding: '12px', textAlign: 'left', borderBottom: '2px solid #ddd' }}>Tanggal</th>
                  <th style={{ padding: '12px', textAlign: 'left', borderBottom: '2px solid #ddd' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {(summary.sells || []).map(sell => (
                  <tr key={sell.id} style={{ borderBottom: '1px solid #eee' }}>
                    <td style={{ padding: '12px' }}>#{sell.id}</td>
                    <td style={{ padding: '12px' }}>{sell.user_email || 'N/A'}</td>
                    <td style={{ padding: '12px' }}>{sell.item_title || 'N/A'}</td>
                    <td style={{ padding: '12px' }}>{sell.quantity}</td>
                    <td style={{ padding: '12px' }}>Rp {sell.total_price?.toLocaleString('id-ID')}</td>
                    <td style={{ padding: '12px' }}>{getStatusBadge(sell.status)}</td>
                    <td style={{ padding: '12px' }}>{new Date(sell.created_at).toLocaleDateString('id-ID')}</td>
                    <td style={{ padding: '12px', display: 'flex', gap: '8px' }}>
                      {sell.status === 'pending' && (
                        <>
                          <button onClick={() => handleUpdateSellStatus(sell.id, 'completed')} style={{ padding: '6px 12px', background: '#28a745', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>Setujui</button>
                          <button onClick={() => handleUpdateSellStatus(sell.id, 'rejected')} style={{ padding: '6px 12px', background: '#dc3545', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>Tolak</button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {(summary.sells || []).length === 0 && <p style={{ textAlign: 'center', padding: '20px', color: '#666' }}>Belum ada request jual.</p>}
          </div>
        </section>
      )}

      {activeTab === 'users' && (
        <section className="card" style={{ background: '#fff', padding: '20px', borderRadius: '12px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}>
          <h2>Daftar User ({users.length})</h2>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: '#f5f5f5' }}>
                  <th style={{ padding: '12px', textAlign: 'left', borderBottom: '2px solid #ddd' }}>ID</th>
                  <th style={{ padding: '12px', textAlign: 'left', borderBottom: '2px solid #ddd' }}>Email</th>
                  <th style={{ padding: '12px', textAlign: 'left', borderBottom: '2px solid #ddd' }}>Nama</th>
                  <th style={{ padding: '12px', textAlign: 'left', borderBottom: '2px solid #ddd' }}>Role</th>
                  <th style={{ padding: '12px', textAlign: 'left', borderBottom: '2px solid #ddd' }}>Saldo</th>
                  <th style={{ padding: '12px', textAlign: 'left', borderBottom: '2px solid #ddd' }}>Tanggal Daftar</th>
                  <th style={{ padding: '12px', textAlign: 'left', borderBottom: '2px solid #ddd' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {users.map(user => (
                  <tr key={user.id} style={{ borderBottom: '1px solid #eee' }}>
                    <td style={{ padding: '12px' }}>#{user.id}</td>
                    <td style={{ padding: '12px' }}>{user.email}</td>
                    <td style={{ padding: '12px' }}>{user.name || '-'}</td>
                    <td style={{ padding: '12px' }}>{getStatusBadge(user.role)}</td>
                    <td style={{ padding: '12px' }}>Rp {user.money?.toLocaleString('id-ID') || 0}</td>
                    <td style={{ padding: '12px' }}>{new Date(user.created_at).toLocaleDateString('id-ID')}</td>
                    <td style={{ padding: '12px', display: 'flex', gap: '8px' }}>
                      {user.role !== 'admin' ? (
                        <button onClick={() => handleUpdateUserRole(user.id, 'admin')} style={{ padding: '6px 12px', background: '#17a2b8', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>Jadikan Admin</button>
                      ) : (
                        <button onClick={() => handleUpdateUserRole(u.id, 'user')} disabled={u.id === user.id} style={{ padding: '6px 12px', background: '#6c757d', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>Hapus Admin</button>
                      )}
                      <button onClick={() => handleDeleteUser(u.id)} disabled={u.id === user.id} style={{ padding: '6px 12px', background: '#dc3545', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>Hapus</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {users.length === 0 && <p style={{ textAlign: 'center', padding: '20px', color: '#666' }}>Belum ada user.</p>}
          </div>
        </section>
      )}
    </main>
  );
}
