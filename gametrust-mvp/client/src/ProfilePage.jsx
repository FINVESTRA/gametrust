import React, { useState, useEffect, useCallback } from 'react';

export default function ProfilePage({ session, authToken, API, navigate, setMessage, supabase }) {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ name: '', phone: '' });
  const [passwordForm, setPasswordForm] = useState({ oldPassword: '', newPassword: '', confirmPassword: '' });
  const [showPasswordForm, setShowPasswordForm] = useState(false);

  const loadProfile = useCallback(async () => {
    if (!session) {
      setMessage('Masuk dulu untuk melihat profil');
      navigate('/auth');
      return;
    }

    try {
      setLoading(true);
      const res = await fetch(`${API}/me`, {
        headers: {
          Authorization: `Bearer ${authToken}`,
          'Content-Type': 'application/json'
        }
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Gagal memuat profil');

      setProfile(data.user);
      setForm({ name: data.user.name || '', phone: data.user.phone || '' });
    } catch (err) {
      setMessage(err.message);
    } finally {
      setLoading(false);
    }
  }, [session, authToken, API, navigate, setMessage]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`${API}/me`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${authToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(form)
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Gagal memperbarui profil');

      setMessage('Profil berhasil diperbarui');
      setEditing(false);
      loadProfile();
    } catch (err) {
      setMessage(err.message);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();

    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setMessage('Konfirmasi password tidak cocok');
      return;
    }

    if (passwordForm.newPassword.length < 6) {
      setMessage('Password minimal 6 karakter');
      return;
    }

    try {
      const { error } = await supabase.auth.updateUser({
        password: passwordForm.newPassword
      });

      if (error) throw error;

      setMessage('Password berhasil diubah');
      setShowPasswordForm(false);
      setPasswordForm({ oldPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      setMessage(err.message || 'Gagal mengubah password');
    }
  };

  if (loading) {
    return (
      <main className="wrap">
        <div style={{ textAlign: 'center', padding: '40px' }}>
          <p>Memuat profil...</p>
        </div>
      </main>
    );
  }

  if (!profile) {
    return null;
  }

  return (
    <main className="wrap">
      <button className="back-home" onClick={() => navigate('/')}>Kembali ke Beranda</button>

      <h2>Profil Saya</h2>

      <div className="card">
        {!editing ? (
          <>
            <div style={{ marginBottom: '20px' }}>
              <h3 style={{ marginTop: 0 }}>{profile.name}</h3>
              <p style={{ color: '#666' }}>{profile.email}</p>
              <p style={{ color: '#666' }}>Peran: <strong>{profile.role}</strong></p>
              {profile.phone && <p style={{ color: '#666' }}>Telepon: {profile.phone}</p>}
            </div>

            <div style={{ display: 'flex', gap: '12px' }}>
              <button onClick={() => setEditing(true)}>Edit Profil</button>
              <button
                onClick={() => setShowPasswordForm(!showPasswordForm)}
                style={{ background: '#ff9800' }}
              >
                {showPasswordForm ? 'Batal' : 'Ubah Password'}
              </button>
            </div>

            {showPasswordForm && (
              <form onSubmit={handleChangePassword} style={{ marginTop: '20px' }}>
                <h3>Ubah Password</h3>
                <input
                  type="password"
                  placeholder="Password Baru"
                  value={passwordForm.newPassword}
                  onChange={e => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
                  required
                  style={{ marginBottom: '8px', width: '100%' }}
                />
                <input
                  type="password"
                  placeholder="Konfirmasi Password Baru"
                  value={passwordForm.confirmPassword}
                  onChange={e => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
                  required
                  style={{ marginBottom: '12px', width: '100%' }}
                />
                <button type="submit">Simpan Password Baru</button>
              </form>
            )}
          </>
        ) : (
          <form onSubmit={handleUpdateProfile}>
            <h3>Edit Profil</h3>
            <div style={{ marginBottom: '12px' }}>
              <label style={{ display: 'block', marginBottom: '4px' }}>Nama</label>
              <input
                type="text"
                value={form.name}
                onChange={e => setForm({ ...form, name: e.target.value })}
                required
                style={{ width: '100%' }}
              />
            </div>
            <div style={{ marginBottom: '12px' }}>
              <label style={{ display: 'block', marginBottom: '4px' }}>Telepon</label>
              <input
                type="tel"
                value={form.phone}
                onChange={e => setForm({ ...form, phone: e.target.value })}
                style={{ width: '100%' }}
              />
            </div>
            <div style={{ display: 'flex', gap: '12px' }}>
              <button type="submit">Simpan</button>
              <button
                type="button"
                onClick={() => setEditing(false)}
                style={{ background: '#999' }}
              >
                Batal
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Stats Section */}
      <div className="card" style={{ marginTop: '20px' }}>
        <h3>Statistik Saya</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px' }}>
          <div style={{ textAlign: 'center', padding: '16px', background: '#f5f5f5', borderRadius: '8px' }}>
            <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#1d54d8' }}>0</div>
            <div style={{ fontSize: '14px', color: '#666' }}>Total Pesanan</div>
          </div>
          <div style={{ textAlign: 'center', padding: '16px', background: '#f5f5f5', borderRadius: '8px' }}>
            <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#4caf50' }}>0</div>
            <div style={{ fontSize: '14px', color: '#666' }}>Selesai</div>
          </div>
          <div style={{ textAlign: 'center', padding: '16px', background: '#f5f5f5', borderRadius: '8px' }}>
            <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#ff9800' }}>0</div>
            <div style={{ fontSize: '14px', color: '#666' }}>Pending</div>
          </div>
        </div>
      </div>
    </main>
  );
}
