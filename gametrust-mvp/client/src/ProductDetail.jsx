import React, { useState, useEffect, useCallback } from 'react';

export default function ProductDetail({ itemId, onBack, addToCart, buy, api, authToken, session, navigate, money, number, setMessage }) {
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [quantity, setQuantity] = useState(1);

  const loadProduct = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch(`${api.replace('/api', '')}/api/items`);
      const data = await res.json();

      if (!res.ok) throw new Error(data.message || 'Gagal memuat produk');

      const found = data.find(item => item.id === Number(itemId));
      if (!found) {
        setMessage('Produk tidak ditemukan');
        navigate('/');
        return;
      }

      setProduct(found);
    } catch (err) {
      setMessage(err.message);
    } finally {
      setLoading(false);
    }
  }, [itemId, api, navigate, setMessage]);

  useEffect(() => {
    loadProduct();
  }, [loadProduct]);

  if (loading) {
    return (
      <main className="wrap">
        <div style={{ textAlign: 'center', padding: '40px' }}>
          <p>Memuat detail produk...</p>
        </div>
      </main>
    );
  }

  if (!product) {
    return null;
  }

  return (
    <main className="wrap">
      <button className="back-home" onClick={onBack}>Kembali ke Beranda</button>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '32px', marginTop: '20px' }}>
        {/* Product Image */}
        <div style={{ background: '#f5f5f5', borderRadius: '12px', padding: '20px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <img
            src="https://assets-prd.ignimgs.com/2024/02/06/untitled-1-1707251485274.jpg"
            alt={product.title}
            style={{ maxWidth: '100%', maxHeight: '400px', objectFit: 'contain' }}
          />
        </div>

        {/* Product Info */}
        <div>
          <span className="item-badge" style={{ marginBottom: '12px', display: 'inline-block' }}>{product.badge || 'Popular'}</span>
          <h1 style={{ marginTop: '8px', marginBottom: '8px' }}>{product.title}</h1>
          <p style={{ color: '#666', marginBottom: '16px' }}>{product.game}</p>

          <div style={{ fontSize: '28px', fontWeight: 'bold', color: '#1d54d8', marginBottom: '16px' }}>
            {money(product.price)}
          </div>

          <p style={{ marginBottom: '16px', lineHeight: '1.6' }}>{product.description}</p>

          <div style={{ marginBottom: '16px' }}>
            <span style={{ color: '#666' }}>Stok tersedia: <strong>{product.stock}</strong></span>
          </div>

          {/* Quantity Selector */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '24px' }}>
            <button
              onClick={() => setQuantity(Math.max(1, quantity - 1))}
              style={{ padding: '8px 16px', fontSize: '18px' }}
              disabled={quantity <= 1}
            >-</button>
            <span style={{ fontSize: '18px', fontWeight: 'bold', minWidth: '40px', textAlign: 'center' }}>{quantity}</span>
            <button
              onClick={() => setQuantity(Math.min(product.stock, quantity + 1))}
              style={{ padding: '8px 16px', fontSize: '18px' }}
              disabled={quantity >= product.stock}
            >+</button>
          </div>

          {/* Action Buttons */}
          <div style={{ display: 'flex', gap: '12px' }}>
            <button
              onClick={() => {
                if (!session) {
                  setMessage('Masuk dulu untuk membeli');
                  navigate('/auth');
                  return;
                }
                buy(product);
              }}
              style={{ flex: 1, padding: '14px', fontSize: '16px', fontWeight: 'bold' }}
              disabled={product.stock < 1}
            >
              {product.stock < 1 ? 'Stok Habis' : 'Beli Sekarang'}
            </button>
            <button
              onClick={() => {
                if (!session) {
                  setMessage('Masuk dulu untuk menambahkan ke keranjang');
                  navigate('/auth');
                  return;
                }
                addToCart(product, quantity);
                setMessage('Ditambahkan ke keranjang!');
              }}
              style={{ flex: 1, padding: '14px', fontSize: '16px', fontWeight: 'bold', background: '#ff9800' }}
              disabled={product.stock < 1}
            >
              + Keranjang
            </button>
          </div>
        </div>
      </div>

      {/* Product Details Section */}
      <section className="card" style={{ marginTop: '32px' }}>
        <h2>Detail Produk</h2>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <tbody>
            <tr style={{ borderBottom: '1px solid #eee' }}>
              <td style={{ padding: '12px 0', color: '#666', width: '200px' }}>Nama Produk</td>
              <td style={{ padding: '12px 0', fontWeight: 'bold' }}>{product.title}</td>
            </tr>
            <tr style={{ borderBottom: '1px solid #eee' }}>
              <td style={{ padding: '12px 0', color: '#666' }}>Game</td>
              <td style={{ padding: '12px 0', fontWeight: 'bold' }}>{product.game}</td>
            </tr>
            <tr style={{ borderBottom: '1px solid #eee' }}>
              <td style={{ padding: '12px 0', color: '#666' }}>Harga</td>
              <td style={{ padding: '12px 0', fontWeight: 'bold' }}>{money(product.price)}</td>
            </tr>
            <tr style={{ borderBottom: '1px solid #eee' }}>
              <td style={{ padding: '12px 0', color: '#666' }}>Stok</td>
              <td style={{ padding: '12px 0', fontWeight: 'bold' }}>{product.stock}</td>
            </tr>
            <tr style={{ borderBottom: '1px solid #eee' }}>
              <td style={{ padding: '12px 0', color: '#666' }}>Kategori</td>
              <td style={{ padding: '12px 0', fontWeight: 'bold' }}>{product.category || product.game}</td>
            </tr>
            <tr>
              <td style={{ padding: '12px 0', color: '#666' }}>Badge</td>
              <td style={{ padding: '12px 0', fontWeight: 'bold' }}>{product.badge || 'Popular'}</td>
            </tr>
          </tbody>
        </table>
      </section>
    </main>
  );
}
