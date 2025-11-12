import { useState, useEffect } from 'react';
import { apiClient } from '../api/client';
import Venues from './Venues';
import Bookings from './Bookings';

type Page = 'dashboard' | 'venues' | 'bookings';

export default function Dashboard({ onLogout }: { onLogout: () => void }) {
  const [currentPage, setCurrentPage] = useState<Page>('dashboard');

  const handleLogout = () => {
    // Logout disabled - no auth yet
    onLogout();
  };

  return (
    <div style={styles.container}>
      <nav style={styles.nav}>
        <div style={styles.navHeader}>
          <h1 style={styles.logo}>Booker Admin</h1>
        </div>
        <div style={styles.navLinks}>
          <button
            onClick={() => setCurrentPage('dashboard')}
            style={{
              ...styles.navLink,
              ...(currentPage === 'dashboard' ? styles.navLinkActive : {}),
            }}
          >
            Dashboard
          </button>
          <button
            onClick={() => setCurrentPage('venues')}
            style={{
              ...styles.navLink,
              ...(currentPage === 'venues' ? styles.navLinkActive : {}),
            }}
          >
            Venues
          </button>
          <button
            onClick={() => setCurrentPage('bookings')}
            style={{
              ...styles.navLink,
              ...(currentPage === 'bookings' ? styles.navLinkActive : {}),
            }}
          >
            Bookings
          </button>
        </div>
      </nav>

      <main style={styles.main}>
        {currentPage === 'dashboard' && <DashboardHome key={currentPage} />}
        {currentPage === 'venues' && <Venues />}
        {currentPage === 'bookings' && <Bookings />}
      </main>
    </div>
  );
}

function DashboardHome() {
  const [stats, setStats] = useState({
    totalVenues: 0,
    totalBookings: 0,
    pendingBookings: 0,
    todayBookings: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      setLoading(true);
      setError('');
      
      const [venues, bookings] = await Promise.all([
        apiClient.getVenues(),
        apiClient.getBookings(),
      ]);

      // Calculate today's date in YYYY-MM-DD format
      const today = new Date().toISOString().split('T')[0];
      
      // Filter bookings
      const pendingBookings = bookings.filter(
        (b) => b.status === 'pending' || b.status === 'held'
      );
      
      const todayBookings = bookings.filter((b) => {
        const bookingDate = b.slot?.date || b.booking_date;
        return bookingDate && bookingDate.startsWith(today);
      });

      setStats({
        totalVenues: venues.length,
        totalBookings: bookings.length,
        pendingBookings: pendingBookings.length,
        todayBookings: todayBookings.length,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load statistics');
      console.error('Failed to load dashboard stats:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div style={styles.dashboard}>
        <h2 style={styles.dashboardTitle}>Dashboard</h2>
        <div style={styles.loading}>Loading statistics...</div>
      </div>
    );
  }

  return (
    <div style={styles.dashboard}>
      <h2 style={styles.dashboardTitle}>Dashboard</h2>
      {error && <div style={styles.error}>{error}</div>}
      <div style={styles.statsGrid}>
        <div style={styles.statCard}>
          <h3 style={styles.statValue}>{stats.totalVenues}</h3>
          <p style={styles.statLabel}>Total Venues</p>
        </div>
        <div style={styles.statCard}>
          <h3 style={styles.statValue}>{stats.totalBookings}</h3>
          <p style={styles.statLabel}>Total Bookings</p>
        </div>
        <div style={styles.statCard}>
          <h3 style={styles.statValue}>{stats.pendingBookings}</h3>
          <p style={styles.statLabel}>Pending Bookings</p>
        </div>
        <div style={styles.statCard}>
          <h3 style={styles.statValue}>{stats.todayBookings}</h3>
          <p style={styles.statLabel}>Today's Bookings</p>
        </div>
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    display: 'flex',
    minHeight: '100vh',
    background: '#f7fafc',
  },
  nav: {
    width: '250px',
    background: 'white',
    borderRight: '1px solid #e2e8f0',
    display: 'flex',
    flexDirection: 'column',
    padding: '1.5rem',
  },
  navHeader: {
    marginBottom: '2rem',
  },
  logo: {
    fontSize: '1.5rem',
    fontWeight: '700',
    color: '#1a202c',
    margin: 0,
  },
  navLinks: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem',
    flex: 1,
  },
  navLink: {
    padding: '0.75rem 1rem',
    background: 'transparent',
    border: 'none',
    borderRadius: '6px',
    textAlign: 'left',
    fontSize: '0.875rem',
    fontWeight: '500',
    color: '#4a5568',
    cursor: 'pointer',
    transition: 'all 0.2s',
  },
  navLinkActive: {
    background: '#667eea',
    color: 'white',
  },
  logoutButton: {
    padding: '0.75rem 1rem',
    background: '#ef4444',
    color: 'white',
    border: 'none',
    borderRadius: '6px',
    fontSize: '0.875rem',
    fontWeight: '500',
    cursor: 'pointer',
    marginTop: 'auto',
  },
  main: {
    flex: 1,
    padding: '2rem',
    overflow: 'auto',
  },
  dashboard: {
    maxWidth: '1200px',
  },
  dashboardTitle: {
    fontSize: '2rem',
    fontWeight: '700',
    color: '#1a202c',
    margin: '0 0 2rem 0',
  },
  statsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
    gap: '1.5rem',
  },
  statCard: {
    background: 'white',
    padding: '1.5rem',
    borderRadius: '8px',
    boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)',
  },
  statValue: {
    fontSize: '2rem',
    fontWeight: '700',
    color: '#667eea',
    margin: '0 0 0.5rem 0',
  },
  statLabel: {
    fontSize: '0.875rem',
    color: '#718096',
    margin: 0,
  },
  loading: {
    padding: '2rem',
    textAlign: 'center',
    color: '#718096',
  },
  error: {
    padding: '1rem',
    background: '#fee2e2',
    color: '#dc2626',
    borderRadius: '6px',
    marginBottom: '1rem',
  },
};

