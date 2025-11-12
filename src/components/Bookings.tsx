import { useState, useEffect } from 'react';
import { apiClient, Booking, Venue, Room, Table, CreateBookingRequest } from '../api/client';
import PhoneInput, { formatPhone } from './PhoneInput';

export default function Bookings() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [venues, setVenues] = useState<Venue[]>([]);
  const [rooms, setRooms] = useState<Record<string, Room[]>>({});
  const [tables, setTables] = useState<Record<string, Table[]>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [bookingsData, venuesData] = await Promise.all([
        apiClient.getBookings(),
        apiClient.getVenues(),
      ]);
      setBookings(bookingsData);
      setVenues(venuesData);
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const loadRooms = async (venueId: string) => {
    try {
      const data = await apiClient.getRooms(venueId);
      setRooms(prev => ({ ...prev, [venueId]: data }));
      // Load tables for each room
      for (const room of data) {
        await loadTables(room.id);
      }
    } catch (err) {
      console.error('Failed to load rooms:', err);
    }
  };

  const loadTables = async (roomId: string) => {
    try {
      const data = await apiClient.getTables(roomId);
      setTables(prev => ({ ...prev, [roomId]: data }));
    } catch (err) {
      console.error('Failed to load tables:', err);
    }
  };

  const handleConfirm = async (id: string) => {
    try {
      await apiClient.confirmBooking(id);
      loadData();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to confirm booking');
    }
  };

  const handleCancel = async (id: string) => {
    if (!confirm('Are you sure you want to cancel this booking?')) return;
    
    try {
      await apiClient.cancelBooking(id);
      loadData();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to cancel booking');
    }
  };

  const handleSeat = async (id: string) => {
    try {
      await apiClient.markSeated(id);
      loadData();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to mark as seated');
    }
  };

  const handleFinish = async (id: string) => {
    try {
      await apiClient.markFinished(id);
      loadData();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to mark as finished');
    }
  };

  const getStatusColor = (status: Booking['status']) => {
    const colors: Record<string, string> = {
      pending: '#f59e0b',
      held: '#f59e0b',
      confirmed: '#10b981',
      seated: '#3b82f6',
      finished: '#6b7280',
      cancelled: '#ef4444',
      no_show: '#dc2626',
      expired: '#9ca3af',
      rejected: '#dc2626',
    };
    return colors[status] || '#6b7280';
  };

  const formatDate = (booking: Booking): string => {
    const date = booking.slot?.date || booking.booking_date;
    if (!date) return 'N/A';
    try {
      // Handle YYYY-MM-DD format
      if (date.match(/^\d{4}-\d{2}-\d{2}$/)) {
        const [year, month, day] = date.split('-');
        return `${day}.${month}.${year}`;
      }
      // Try to parse as Date
      const parsed = new Date(date);
      if (!isNaN(parsed.getTime())) {
        return parsed.toLocaleDateString('ru-RU');
      }
      return date;
    } catch {
      return date;
    }
  };

  const formatTime = (booking: Booking): string => {
    return booking.slot?.start_time || booking.booking_time || 'N/A';
  };

  if (loading) {
    return <div style={styles.loading}>Loading bookings...</div>;
  }

  return (
    <div>
      <div style={styles.header}>
        <h2 style={styles.title}>Bookings</h2>
        <button
          onClick={() => setShowCreateModal(true)}
          style={styles.addButton}
        >
          + Create Booking
        </button>
      </div>

      {error && <div style={styles.error}>{error}</div>}

      <div style={styles.tableContainer}>
        <table style={styles.table}>
          <thead>
            <tr>
              <th style={styles.th}>Customer</th>
              <th style={styles.th}>Date & Time</th>
              <th style={styles.th}>Party Size</th>
              <th style={styles.th}>Status</th>
              <th style={styles.th}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {bookings.length === 0 ? (
              <tr>
                <td colSpan={5} style={styles.emptyCell}>
                  No bookings found.
                </td>
              </tr>
            ) : (
              bookings.map((booking) => (
                <tr key={booking.id}>
                  <td style={styles.td}>
                    <div>
                      <div style={styles.customerName}>{booking.customer_name}</div>
                      <div style={styles.customerContact}>{formatPhone(booking.customer_phone)}</div>
                    </div>
                  </td>
                  <td style={styles.td}>
                    <div>{formatDate(booking)}</div>
                    <div style={styles.time}>{formatTime(booking)}</div>
                  </td>
                  <td style={styles.td}>{booking.party_size}</td>
                  <td style={styles.td}>
                    <span
                      style={{
                        ...styles.statusBadge,
                        background: getStatusColor(booking.status),
                      }}
                    >
                      {booking.status}
                    </span>
                  </td>
                  <td style={styles.td}>
                    <div style={styles.actionButtons}>
                      {(booking.status === 'pending' || booking.status === 'held') && (
                        <>
                          <button
                            onClick={() => handleConfirm(booking.id)}
                            style={styles.confirmButton}
                          >
                            Confirm
                          </button>
                          <button
                            onClick={() => handleCancel(booking.id)}
                            style={styles.cancelButton}
                          >
                            Cancel
                          </button>
                        </>
                      )}
                      {booking.status === 'confirmed' && (
                        <button
                          onClick={() => handleSeat(booking.id)}
                          style={styles.seatButton}
                        >
                          Mark Seated
                        </button>
                      )}
                      {booking.status === 'seated' && (
                        <button
                          onClick={() => handleFinish(booking.id)}
                          style={styles.finishButton}
                        >
                          Mark Finished
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {showCreateModal && (
        <CreateBookingModal
          venues={venues}
          rooms={rooms}
          tables={tables}
          onLoadRooms={loadRooms}
          onClose={() => setShowCreateModal(false)}
          onSave={() => {
            setShowCreateModal(false);
            loadData();
          }}
        />
      )}
    </div>
  );
}

function CreateBookingModal({
  venues,
  rooms,
  tables,
  onLoadRooms,
  onClose,
  onSave,
}: {
  venues: Venue[];
  rooms: Record<string, Room[]>;
  tables: Record<string, Table[]>;
  onLoadRooms: (venueId: string) => Promise<void>;
  onClose: () => void;
  onSave: () => void;
}) {
  const [localTables, setLocalTables] = useState<Record<string, Table[]>>(tables);
  const [formData, setFormData] = useState<CreateBookingRequest>({
    venue_id: '',
    table: {
      venue_id: '',
      room_id: '',
      table_id: '',
    },
    slot: {
      date: new Date().toISOString().split('T')[0],
      start_time: '18:00',
      duration_minutes: 120,
    },
    party_size: 2,
    customer_name: '',
    customer_phone: '',
    comment: '',
  });
  const [saving, setSaving] = useState(false);

  const selectedVenue = venues.find(v => v.id === formData.venue_id);
  const selectedRooms = formData.venue_id ? (rooms[formData.venue_id] || []) : [];
  const selectedTables = formData.table.room_id ? (localTables[formData.table.room_id] || []) : [];

  const handleVenueChange = async (venueId: string) => {
    setFormData(prev => ({
      ...prev,
      venue_id: venueId,
      table: {
        venue_id: venueId,
        room_id: '',
        table_id: '',
      },
    }));
    if (venueId && !rooms[venueId]) {
      await onLoadRooms(venueId);
    }
  };

  const handleRoomChange = async (roomId: string) => {
    setFormData(prev => ({
      ...prev,
      table: {
        ...prev.table,
        room_id: roomId,
        table_id: '',
      },
    }));
    if (roomId && !localTables[roomId]) {
      const tablesData = await apiClient.getTables(roomId);
      setLocalTables(prev => ({ ...prev, [roomId]: tablesData }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    try {
      await apiClient.createBooking(formData);
      onSave();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to create booking');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={styles.modalOverlay} onClick={onClose}>
      <div style={styles.modal} onClick={(e) => e.stopPropagation()}>
        <h3 style={styles.modalTitle}>Create Booking</h3>
        <form onSubmit={handleSubmit}>
          <div style={styles.formField}>
            <label style={styles.label}>Venue *</label>
            <select
              value={formData.venue_id}
              onChange={(e) => handleVenueChange(e.target.value)}
              required
              style={styles.select}
            >
              <option value="">Select a venue</option>
              {venues.map((venue) => (
                <option key={venue.id} value={venue.id}>
                  {venue.name}
                </option>
              ))}
            </select>
          </div>

          {formData.venue_id && (
            <>
              <div style={styles.formField}>
                <label style={styles.label}>Room *</label>
                <select
                  value={formData.table.room_id}
                  onChange={(e) => handleRoomChange(e.target.value)}
                  required
                  style={styles.select}
                >
                  <option value="">Select a room</option>
                  {selectedRooms.map((room) => (
                    <option key={room.id} value={room.id}>
                      {room.name}
                    </option>
                  ))}
                </select>
              </div>

              {formData.table.room_id && (
                <div style={styles.formField}>
                  <label style={styles.label}>Table *</label>
                  <select
                    value={formData.table.table_id}
                    onChange={(e) => {
                      setFormData(prev => ({
                        ...prev,
                        table: {
                          ...prev.table,
                          table_id: e.target.value,
                        },
                      }));
                    }}
                    required
                    style={styles.select}
                  >
                    <option value="">Select a table</option>
                    {selectedTables.map((table) => (
                      <option key={table.id} value={table.id}>
                        {table.name} (Capacity: {table.capacity})
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </>
          )}

          <div style={styles.formField}>
            <label style={styles.label}>Date *</label>
            <input
              type="date"
              value={formData.slot.date}
              onChange={(e) => setFormData(prev => ({
                ...prev,
                slot: { ...prev.slot, date: e.target.value },
              }))}
              required
              style={styles.input}
              min={new Date().toISOString().split('T')[0]}
            />
          </div>

          <div style={styles.formField}>
            <label style={styles.label}>Start Time *</label>
            <input
              type="time"
              value={formData.slot.start_time}
              onChange={(e) => setFormData(prev => ({
                ...prev,
                slot: { ...prev.slot, start_time: e.target.value },
              }))}
              required
              style={styles.input}
            />
          </div>

          <div style={styles.formField}>
            <label style={styles.label}>Duration (minutes) *</label>
            <input
              type="number"
              min="30"
              step="30"
              value={formData.slot.duration_minutes}
              onChange={(e) => setFormData(prev => ({
                ...prev,
                slot: { ...prev.slot, duration_minutes: parseInt(e.target.value) || 120 },
              }))}
              required
              style={styles.input}
            />
          </div>

          <div style={styles.formField}>
            <label style={styles.label}>Party Size *</label>
            <input
              type="number"
              min="1"
              value={formData.party_size}
              onChange={(e) => setFormData(prev => ({
                ...prev,
                party_size: parseInt(e.target.value) || 1,
              }))}
              required
              style={styles.input}
            />
          </div>

          <div style={styles.formField}>
            <label style={styles.label}>Customer Name *</label>
            <input
              type="text"
              value={formData.customer_name}
              onChange={(e) => setFormData(prev => ({
                ...prev,
                customer_name: e.target.value,
              }))}
              required
              style={styles.input}
            />
          </div>

          <div style={styles.formField}>
            <PhoneInput
              label="Customer Phone"
              value={formData.customer_phone}
              onChange={(value) => setFormData(prev => ({
                ...prev,
                customer_phone: value,
              }))}
              required
            />
          </div>

          <div style={styles.formField}>
            <label style={styles.label}>Comment</label>
            <textarea
              value={formData.comment || ''}
              onChange={(e) => setFormData(prev => ({
                ...prev,
                comment: e.target.value,
              }))}
              style={styles.textarea}
              rows={3}
            />
          </div>

          <div style={styles.modalActions}>
            <button type="button" onClick={onClose} style={styles.modalCancelButton}>
              Cancel
            </button>
            <button type="submit" disabled={saving} style={styles.saveButton}>
              {saving ? 'Creating...' : 'Create Booking'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '1.5rem',
  },
  title: {
    fontSize: '2rem',
    fontWeight: '700',
    color: '#1a202c',
    margin: 0,
  },
  addButton: {
    padding: '0.75rem 1.5rem',
    background: '#667eea',
    color: 'white',
    border: 'none',
    borderRadius: '6px',
    fontSize: '0.875rem',
    fontWeight: '600',
    cursor: 'pointer',
  },
  error: {
    padding: '1rem',
    background: '#fee2e2',
    color: '#dc2626',
    borderRadius: '6px',
    marginBottom: '1rem',
  },
  loading: {
    padding: '2rem',
    textAlign: 'center',
    color: '#718096',
  },
  tableContainer: {
    background: 'white',
    borderRadius: '8px',
    overflow: 'hidden',
    boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)',
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse',
  },
  th: {
    padding: '1rem',
    textAlign: 'left',
    background: '#f7fafc',
    fontWeight: '600',
    color: '#4a5568',
    borderBottom: '2px solid #e2e8f0',
  },
  td: {
    padding: '1rem',
    borderBottom: '1px solid #e2e8f0',
    color: '#2d3748',
  },
  emptyCell: {
    padding: '2rem',
    textAlign: 'center',
    color: '#718096',
  },
  customerName: {
    fontWeight: '600',
    marginBottom: '0.25rem',
  },
  customerContact: {
    fontSize: '0.875rem',
    color: '#718096',
  },
  time: {
    fontSize: '0.875rem',
    color: '#718096',
  },
  statusBadge: {
    display: 'inline-block',
    padding: '0.25rem 0.75rem',
    borderRadius: '12px',
    color: 'white',
    fontSize: '0.75rem',
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  actionButtons: {
    display: 'flex',
    gap: '0.5rem',
    flexWrap: 'wrap',
  },
  confirmButton: {
    padding: '0.5rem 1rem',
    background: '#10b981',
    color: 'white',
    border: 'none',
    borderRadius: '4px',
    fontSize: '0.875rem',
    cursor: 'pointer',
  },
  cancelButton: {
    padding: '0.5rem 1rem',
    background: '#ef4444',
    color: 'white',
    border: 'none',
    borderRadius: '4px',
    fontSize: '0.875rem',
    cursor: 'pointer',
  },
  seatButton: {
    padding: '0.5rem 1rem',
    background: '#3b82f6',
    color: 'white',
    border: 'none',
    borderRadius: '4px',
    fontSize: '0.875rem',
    cursor: 'pointer',
  },
  finishButton: {
    padding: '0.5rem 1rem',
    background: '#6b7280',
    color: 'white',
    border: 'none',
    borderRadius: '4px',
    fontSize: '0.875rem',
    cursor: 'pointer',
  },
  modalOverlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    background: 'rgba(0, 0, 0, 0.5)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
  },
  modal: {
    background: 'white',
    borderRadius: '8px',
    padding: '2rem',
    width: '90%',
    maxWidth: '600px',
    maxHeight: '90vh',
    overflow: 'auto',
  },
  modalTitle: {
    fontSize: '1.5rem',
    fontWeight: '700',
    margin: '0 0 1.5rem 0',
    color: '#1a202c',
  },
  formField: {
    marginBottom: '1rem',
  },
  label: {
    display: 'block',
    fontSize: '0.875rem',
    fontWeight: '500',
    color: '#374151',
    marginBottom: '0.5rem',
  },
  input: {
    width: '100%',
    padding: '0.75rem',
    border: '1px solid #e2e8f0',
    borderRadius: '6px',
    fontSize: '1rem',
    boxSizing: 'border-box',
  },
  select: {
    width: '100%',
    padding: '0.75rem',
    border: '1px solid #e2e8f0',
    borderRadius: '6px',
    fontSize: '1rem',
    boxSizing: 'border-box',
    background: 'white',
  },
  textarea: {
    width: '100%',
    padding: '0.75rem',
    border: '1px solid #e2e8f0',
    borderRadius: '6px',
    fontSize: '1rem',
    boxSizing: 'border-box',
    fontFamily: 'inherit',
    resize: 'vertical',
  },
  modalActions: {
    display: 'flex',
    gap: '1rem',
    justifyContent: 'flex-end',
    marginTop: '1.5rem',
  },
  modalCancelButton: {
    padding: '0.75rem 1.5rem',
    background: '#e2e8f0',
    color: '#4a5568',
    border: 'none',
    borderRadius: '6px',
    fontSize: '0.875rem',
    fontWeight: '500',
    cursor: 'pointer',
  },
  saveButton: {
    padding: '0.75rem 1.5rem',
    background: '#667eea',
    color: 'white',
    border: 'none',
    borderRadius: '6px',
    fontSize: '0.875rem',
    fontWeight: '500',
    cursor: 'pointer',
  },
};
