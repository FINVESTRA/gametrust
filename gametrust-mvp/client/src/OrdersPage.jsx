import React, { useState, useEffect, useCallback } from 'react';

export default function OrdersPage({ session, authToken, API, navigate, money, setMessage }) {
  const [orders, setOrders] = useState({ buys: [], sells: [] });
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('buys');

  const loadOrders = useCallback(async () => {
    if (!session) {
      setMessage('Masuk dulu untuk melihat pesanan');
      navigate('/auth');
      return;
    }

    try {
      setLoading(true);
      const res = await fetch(`${API}/me/activity`, {
        headers: {
          Authorization: `Bearer ${authToken}`,
          'Content-Type': 'application/json'
        }
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Gagal memuat pesanan');

      setOrders(data);
    } catch (err) {
      setMessage(err.message);
    } finally {
      setLoading(false);
    }
  }, [session, authToken, API, navigate, setMessage]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  // Check URL params for payment status
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const status = params.get('status');
    if (status === 'success') {
      setMessage('Pembayaran berhasil! Pesanan Anda sedang diproses.');
    } else if (status === 'pending') {
      setMessage('Pembayaran pending. Silakan selesaikan pembayaran.');
    } else if (status === 'error') {
      setMessage('Pembayaran gagal. Silakan coba lagi.');
    }
  }, [setMessage]);

  const getStatusBadge = (status) => {
    const statusMap = {
      'pending': { label: 'Menunggu', color: '#ff9800', bg: '#fff3e0' },
      'pending_payment': { label: 'Menunggu Pembayaran', color: '#2196f3', bg: '#e3f2fd' },
      'paid': { label: 'Dibayar', color: '#4caf50', bg: '#e8f5e9' },
      'approved': { label: 'Disetujui', color: '#4caf50', bg: '#e8f5e9' },
      'rejected': { label: 'Ditolak', color: '#f44336', bg: '#ffebee' },
      'cancelled': { label: 'Dibatalkan', color: '#9e9e9e', bg: '#f5f5f5' },
      'completed': { label: 'Selesai', color: '#4caf50', bg: '#e8f5e9' }
    };

    const config = statusMap[status] || { label: status, color: '#666', bg: '#f5f5f5' };

    return (
      <span style={{
        display: 'inline-block',
        padding: '4px 12px',
        borderRadius: '12px',
        fontSize: '12px',
        fontWeight: 'bold',
        color: config.color,
        background: config.bg
      }}>
        {config.label}
      </span>
    );
  };

  if (loading) {
    return (
      <main className="wrap">
        <div style={{ textAlign: 'center', padding: '40px' }}>
          <p>Memuat pesanan...</p>
        </div>
      </main>
    );
  }

  return (
    <main className="wrap">
      <button className="back-home" onClick={() => navigate('/')}>Kembali ke Beranda</button>

      <h2>Pesanan Saya</h2>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '12px', marginBottom: '20px' }}>
        <button
          onClick={() => setActiveTab('buys')}
          style={{
            padding: '10px 20px',
            borderRadius: '8px',
            border: 'none',
            background: activeTab === 'buys' ? '#1d54d8' : '#f5f5f5',
            color: activeTab === 'buys' ? '#fff' : '#333',
            fontWeight: 'bold',
            cursor: 'pointer'
          }}
        >
          Pembelian ({orders.buys?.length || 0})
        </button>
        <button
          onClick={() => setActiveTab('sells')}
          style={{
            padding: '10px 20px',
            borderRadius: '8px',
            border: 'none',
            background: activeTab === 'sells' ? '#1d54d8' : '#f5f5f5',
            color: activeTab === 'sells' ? '#fff' : '#333',
            fontWeight: 'bold',
            cursor: 'pointer'
          }}
        >
          Penjualan ({orders.sells?.length || 0})
        </button>
      </div>

      {/* Buy Orders */}
      {activeTab === 'buys' && (
        <div className="card">
          {!orders.buys || orders.buys.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px' }}>
              <p>Belum ada pesanan pembelian</p>
              <button onClick={() => navigate('/')}>Mulai Belanja</button>
            </div>
          ) : (
            <div>
              {orders.buys.map(order => (
                <div key={order.id} style={{
                  padding: '16px',
                  borderBottom: '1px solid #eee',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}>
                  <div>
                    <h4 style={{ margin: '0 0 4px 0' }}>{order.title || 'Item'}</h4>
                    <p style={{ margin: '0 0 4px 0', color: '#666', fontSize: '14px' }}>{order.game}</p>
                    <p style={{ margin: 0, fontWeight: 'bold' }}>{money(order.total_price)}</p>
                    <p style={{ margin: '4px 0 0 0', fontSize: '12px', color: '#999' }}>
                      {new Date(order.created_at).toLocaleDateString('id-ID')}
                    </p>
                  </div>
                  <div>
                    {getStatusBadge(order.status)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Sell Orders */}
      {activeTab === 'sells' && (
        <div className="card">
          {!orders.sells || orders.sells.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px' }}>
              <p>Belum ada pesanan penjualan</p>
              <button onClick={() => navigate('/')}>Mulai Jual</button>
            </div>
          ) : (
            <div>
              {orders.sells.map(order => (
                <div key={order.id} style={{
                  padding: '16px',
                  borderBottom: '1px solid #eee',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}>
                  <div>
                    <h4 style={{ margin: '0 0 4px 0' }}>{order.title}</h4>
                    <p style={{ margin: '0 0 4px 0', color: '#666', fontSize: '14px' }}>{order.game}</p>
                    <p style={{ margin: 0, fontWeight: 'bold' }}>{money(order.asking_price)}</p>
                    <p style={{ margin: '4px 0 0 0', fontSize: '12px', color: '#999' }}>
                      {new Date(order.created_at).toLocaleDateString('id-ID')}
                    </p>
                  </div>
                  <div>
                    {getStatusBadge(order.status)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </main>
  );
}
