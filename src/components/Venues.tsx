import { useState, useEffect } from 'react';
import { apiClient, Venue, Room, Table } from '../api/client';
import PhoneInput, { formatPhone } from './PhoneInput';

export default function Venues() {
  const [venues, setVenues] = useState<Venue[]>([]);
  const [expandedVenues, setExpandedVenues] = useState<Set<string>>(new Set());
  const [rooms, setRooms] = useState<Record<string, Room[]>>({});
  const [tables, setTables] = useState<Record<string, Table[]>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showVenueModal, setShowVenueModal] = useState(false);
  const [showRoomModal, setShowRoomModal] = useState(false);
  const [showTableModal, setShowTableModal] = useState(false);
  const [editingVenue, setEditingVenue] = useState<Venue | null>(null);
  const [editingRoom, setEditingRoom] = useState<{ room: Room | null; venueId: string } | null>(null);
  const [editingTable, setEditingTable] = useState<{ table: Table | null; roomId: string } | null>(null);

  useEffect(() => {
    loadVenues();
  }, []);

  const loadVenues = async () => {
    try {
      setLoading(true);
      const data = await apiClient.getVenues();
      setVenues(data);
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load venues');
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

  const toggleVenue = async (venueId: string) => {
    const newExpanded = new Set(expandedVenues);
    if (newExpanded.has(venueId)) {
      newExpanded.delete(venueId);
    } else {
      newExpanded.add(venueId);
      if (!rooms[venueId]) {
        await loadRooms(venueId);
      }
    }
    setExpandedVenues(newExpanded);
  };

  const handleDeleteVenue = async (id: string) => {
    if (!confirm('Are you sure you want to delete this venue? This will delete all rooms and tables.')) return;
    
    try {
      await apiClient.deleteVenue(id);
      loadVenues();
      const newExpanded = new Set(expandedVenues);
      newExpanded.delete(id);
      setExpandedVenues(newExpanded);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to delete venue');
    }
  };

  const handleDeleteRoom = async (roomId: string, venueId: string) => {
    if (!confirm('Are you sure you want to delete this room? This will delete all tables in this room.')) return;
    
    try {
      await apiClient.deleteRoom(roomId);
      await loadRooms(venueId);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to delete room');
    }
  };

  const handleDeleteTable = async (tableId: string, roomId: string) => {
    if (!confirm('Are you sure you want to delete this table?')) return;
    
    try {
      await apiClient.deleteTable(tableId);
      await loadTables(roomId);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to delete table');
    }
  };

  if (loading) {
    return <div style={styles.loading}>Loading venues...</div>;
  }

  return (
    <div>
      <div style={styles.header}>
        <h2 style={styles.title}>Venues</h2>
        <button
          onClick={() => {
            setEditingVenue(null);
            setShowVenueModal(true);
          }}
          style={styles.addButton}
        >
          + Add Venue
        </button>
      </div>

      {error && <div style={styles.error}>{error}</div>}

      <div style={styles.venuesList}>
        {venues.length === 0 ? (
          <div style={styles.emptyState}>No venues found. Create your first venue!</div>
        ) : (
          venues.map((venue) => (
            <div key={venue.id} style={styles.venueCard}>
              <div style={styles.venueHeader}>
                <div style={styles.venueInfo}>
                  <h3 style={styles.venueName}>{venue.name}</h3>
                  <div style={styles.venueDetails}>
                    <div>{venue.address}</div>
                    {venue.phone && <div>Phone: {formatPhone(venue.phone)}</div>}
                    {venue.email && <div>Email: {venue.email}</div>}
                  </div>
                </div>
                <div style={styles.venueActions}>
                  <button
                    onClick={() => {
                      setEditingVenue(venue);
                      setShowVenueModal(true);
                    }}
                    style={styles.editButton}
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => handleDeleteVenue(venue.id)}
                    style={styles.deleteButton}
                  >
                    Delete
                  </button>
                  <button
                    onClick={() => toggleVenue(venue.id)}
                    style={styles.toggleButton}
                  >
                    {expandedVenues.has(venue.id) ? '▼' : '▶'}
                  </button>
                </div>
              </div>

              {expandedVenues.has(venue.id) && (
                <div style={styles.venueContent}>
                  <div style={styles.roomsHeader}>
                    <h4 style={styles.sectionTitle}>Rooms</h4>
                    <button
                      onClick={() => {
                        setEditingRoom({ room: null, venueId: venue.id });
                        setShowRoomModal(true);
                      }}
                      style={styles.addSmallButton}
                    >
                      + Add Room
                    </button>
                  </div>

                  {rooms[venue.id]?.length === 0 ? (
                    <div style={styles.emptySection}>No rooms. Add your first room!</div>
                  ) : (
                    rooms[venue.id]?.map((room) => (
                      <div key={room.id} style={styles.roomCard}>
                        <div style={styles.roomHeader}>
                          <div style={styles.roomInfo}>
                            <h5 style={styles.roomName}>{room.name}</h5>
                          </div>
                          <div style={styles.roomActions}>
                            <button
                              onClick={() => {
                                setEditingRoom({ room, venueId: venue.id });
                                setShowRoomModal(true);
                              }}
                              style={styles.editSmallButton}
                            >
                              Edit
                            </button>
                            <button
                              onClick={() => handleDeleteRoom(room.id, venue.id)}
                              style={styles.deleteSmallButton}
                            >
                              Delete
                            </button>
                            <button
                              onClick={() => {
                                setEditingTable({ table: null, roomId: room.id });
                                setShowTableModal(true);
                              }}
                              style={styles.addSmallButton}
                            >
                              + Add Table
                            </button>
                          </div>
                        </div>

                        <div style={styles.tablesList}>
                          {tables[room.id]?.length === 0 ? (
                            <div style={styles.emptySection}>No tables. Add your first table!</div>
                          ) : (
                            tables[room.id]?.map((table) => (
                              <div key={table.id} style={styles.tableCard}>
                                <div style={styles.tableInfo}>
                                  <div style={styles.tableName}>{table.name}</div>
                                  <div style={styles.tableDetails}>
                                    Capacity: {table.capacity} | 
                                    {table.can_merge ? ' Can merge' : ' Cannot merge'}
                                    {table.zone && ` | Zone: ${table.zone}`}
                                  </div>
                                </div>
                                <div style={styles.tableActions}>
                                  <button
                                    onClick={() => {
                                      setEditingTable({ table, roomId: room.id });
                                      setShowTableModal(true);
                                    }}
                                    style={styles.editSmallButton}
                                  >
                                    Edit
                                  </button>
                                  <button
                                    onClick={() => handleDeleteTable(table.id, room.id)}
                                    style={styles.deleteSmallButton}
                                  >
                                    Delete
                                  </button>
                                </div>
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {showVenueModal && (
        <VenueModal
          venue={editingVenue}
          onClose={() => {
            setShowVenueModal(false);
            setEditingVenue(null);
          }}
          onSave={() => {
            setShowVenueModal(false);
            setEditingVenue(null);
            loadVenues();
          }}
        />
      )}

      {showRoomModal && editingRoom && (
        <RoomModal
          room={editingRoom.room}
          venueId={editingRoom.venueId}
          onClose={() => {
            setShowRoomModal(false);
            setEditingRoom(null);
          }}
          onSave={async () => {
            setShowRoomModal(false);
            setEditingRoom(null);
            await loadRooms(editingRoom.venueId);
          }}
        />
      )}

      {showTableModal && editingTable && (
        <TableModal
          table={editingTable.table}
          roomId={editingTable.roomId}
          onClose={() => {
            setShowTableModal(false);
            setEditingTable(null);
          }}
          onSave={async () => {
            setShowTableModal(false);
            setEditingTable(null);
            await loadTables(editingTable.roomId);
          }}
        />
      )}
    </div>
  );
}

function VenueModal({
  venue,
  onClose,
  onSave,
}: {
  venue: Venue | null;
  onClose: () => void;
  onSave: () => void;
}) {
  const [formData, setFormData] = useState({
    name: venue?.name || '',
    address: venue?.address || '',
    phone: venue?.phone || '',
    email: venue?.email || '',
  });
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    try {
      if (venue) {
        await apiClient.updateVenue(venue.id, formData);
      } else {
        await apiClient.createVenue(formData);
      }
      onSave();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to save venue');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={styles.modalOverlay} onClick={onClose}>
      <div style={styles.modal} onClick={(e) => e.stopPropagation()}>
        <h3 style={styles.modalTitle}>
          {venue ? 'Edit Venue' : 'Create Venue'}
        </h3>
        <form onSubmit={handleSubmit}>
          <div style={styles.formField}>
            <label style={styles.label}>Name *</label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              required
              style={styles.input}
            />
          </div>
          <div style={styles.formField}>
            <label style={styles.label}>Address *</label>
            <input
              type="text"
              value={formData.address}
              onChange={(e) => setFormData({ ...formData, address: e.target.value })}
              required
              style={styles.input}
            />
          </div>
          <div style={styles.formField}>
            <PhoneInput
              label="Phone"
              value={formData.phone}
              onChange={(value) => setFormData({ ...formData, phone: value })}
            />
          </div>
          <div style={styles.formField}>
            <label style={styles.label}>Email</label>
            <input
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              style={styles.input}
            />
          </div>
          <div style={styles.modalActions}>
            <button type="button" onClick={onClose} style={styles.cancelButton}>
              Cancel
            </button>
            <button type="submit" disabled={saving} style={styles.saveButton}>
              {saving ? 'Saving...' : 'Save'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function RoomModal({
  room,
  venueId,
  onClose,
  onSave,
}: {
  room: Room | null;
  venueId: string;
  onClose: () => void;
  onSave: () => void;
}) {
  const [formData, setFormData] = useState({
    name: room?.name || '',
  });
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    try {
      if (room) {
        await apiClient.updateRoom(room.id, formData.name);
      } else {
        await apiClient.createRoom(venueId, formData.name);
      }
      onSave();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to save room');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={styles.modalOverlay} onClick={onClose}>
      <div style={styles.modal} onClick={(e) => e.stopPropagation()}>
        <h3 style={styles.modalTitle}>
          {room ? 'Edit Room' : 'Create Room'}
        </h3>
        <form onSubmit={handleSubmit}>
          <div style={styles.formField}>
            <label style={styles.label}>Name *</label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              required
              style={styles.input}
            />
          </div>
          <div style={styles.modalActions}>
            <button type="button" onClick={onClose} style={styles.cancelButton}>
              Cancel
            </button>
            <button type="submit" disabled={saving} style={styles.saveButton}>
              {saving ? 'Saving...' : 'Save'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function TableModal({
  table,
  roomId,
  onClose,
  onSave,
}: {
  table: Table | null;
  roomId: string;
  onClose: () => void;
  onSave: () => void;
}) {
  const [formData, setFormData] = useState({
    name: table?.name || '',
    capacity: table?.capacity || 2,
    can_merge: table?.can_merge || false,
    zone: table?.zone || '',
  });
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    try {
      if (table) {
        await apiClient.updateTable(table.id, {
          name: formData.name,
          capacity: formData.capacity,
          can_merge: formData.can_merge,
          zone: formData.zone,
        });
      } else {
        await apiClient.createTable(roomId, {
          name: formData.name,
          capacity: formData.capacity,
          can_merge: formData.can_merge,
          zone: formData.zone || undefined,
        });
      }
      onSave();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to save table');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={styles.modalOverlay} onClick={onClose}>
      <div style={styles.modal} onClick={(e) => e.stopPropagation()}>
        <h3 style={styles.modalTitle}>
          {table ? 'Edit Table' : 'Create Table'}
        </h3>
        <form onSubmit={handleSubmit}>
          <div style={styles.formField}>
            <label style={styles.label}>Name *</label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              required
              style={styles.input}
            />
          </div>
          <div style={styles.formField}>
            <label style={styles.label}>Capacity *</label>
            <input
              type="number"
              min="1"
              value={formData.capacity}
              onChange={(e) => setFormData({ ...formData, capacity: parseInt(e.target.value) || 1 })}
              required
              style={styles.input}
            />
          </div>
          <div style={styles.formField}>
            <label style={styles.label}>
              <input
                type="checkbox"
                checked={formData.can_merge}
                onChange={(e) => setFormData({ ...formData, can_merge: e.target.checked })}
                style={styles.checkbox}
              />
              Can merge with other tables
            </label>
          </div>
          <div style={styles.formField}>
            <label style={styles.label}>Zone</label>
            <input
              type="text"
              value={formData.zone}
              onChange={(e) => setFormData({ ...formData, zone: e.target.value })}
              style={styles.input}
              placeholder="e.g., Window, Terrace, VIP"
            />
          </div>
          <div style={styles.modalActions}>
            <button type="button" onClick={onClose} style={styles.cancelButton}>
              Cancel
            </button>
            <button type="submit" disabled={saving} style={styles.saveButton}>
              {saving ? 'Saving...' : 'Save'}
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
  venuesList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem',
  },
  venueCard: {
    background: 'white',
    borderRadius: '8px',
    padding: '1.5rem',
    boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)',
  },
  venueHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  venueInfo: {
    flex: 1,
  },
  venueName: {
    fontSize: '1.25rem',
    fontWeight: '600',
    margin: '0 0 0.5rem 0',
    color: '#1a202c',
  },
  venueDetails: {
    fontSize: '0.875rem',
    color: '#718096',
    lineHeight: '1.5',
  },
  venueActions: {
    display: 'flex',
    gap: '0.5rem',
    alignItems: 'center',
  },
  venueContent: {
    marginTop: '1.5rem',
    paddingTop: '1.5rem',
    borderTop: '1px solid #e2e8f0',
  },
  roomsHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '1rem',
  },
  sectionTitle: {
    fontSize: '1rem',
    fontWeight: '600',
    color: '#4a5568',
    margin: 0,
  },
  roomCard: {
    background: '#f7fafc',
    borderRadius: '6px',
    padding: '1rem',
    marginBottom: '1rem',
  },
  roomHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '0.75rem',
  },
  roomInfo: {
    flex: 1,
  },
  roomName: {
    fontSize: '1rem',
    fontWeight: '600',
    margin: 0,
    color: '#2d3748',
  },
  roomActions: {
    display: 'flex',
    gap: '0.5rem',
  },
  tablesList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem',
  },
  tableCard: {
    background: 'white',
    borderRadius: '4px',
    padding: '0.75rem',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    border: '1px solid #e2e8f0',
  },
  tableInfo: {
    flex: 1,
  },
  tableName: {
    fontWeight: '500',
    marginBottom: '0.25rem',
    color: '#2d3748',
  },
  tableDetails: {
    fontSize: '0.75rem',
    color: '#718096',
  },
  tableActions: {
    display: 'flex',
    gap: '0.5rem',
  },
  emptyState: {
    padding: '2rem',
    textAlign: 'center',
    color: '#718096',
    background: 'white',
    borderRadius: '8px',
  },
  emptySection: {
    padding: '1rem',
    textAlign: 'center',
    color: '#a0aec0',
    fontSize: '0.875rem',
  },
  editButton: {
    padding: '0.5rem 1rem',
    background: '#667eea',
    color: 'white',
    border: 'none',
    borderRadius: '4px',
    fontSize: '0.875rem',
    cursor: 'pointer',
  },
  deleteButton: {
    padding: '0.5rem 1rem',
    background: '#ef4444',
    color: 'white',
    border: 'none',
    borderRadius: '4px',
    fontSize: '0.875rem',
    cursor: 'pointer',
  },
  toggleButton: {
    padding: '0.5rem 1rem',
    background: '#e2e8f0',
    color: '#4a5568',
    border: 'none',
    borderRadius: '4px',
    fontSize: '0.875rem',
    cursor: 'pointer',
  },
  addSmallButton: {
    padding: '0.375rem 0.75rem',
    background: '#667eea',
    color: 'white',
    border: 'none',
    borderRadius: '4px',
    fontSize: '0.75rem',
    cursor: 'pointer',
  },
  editSmallButton: {
    padding: '0.375rem 0.75rem',
    background: '#667eea',
    color: 'white',
    border: 'none',
    borderRadius: '4px',
    fontSize: '0.75rem',
    cursor: 'pointer',
  },
  deleteSmallButton: {
    padding: '0.375rem 0.75rem',
    background: '#ef4444',
    color: 'white',
    border: 'none',
    borderRadius: '4px',
    fontSize: '0.75rem',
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
    maxWidth: '500px',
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
  checkbox: {
    marginRight: '0.5rem',
  },
  modalActions: {
    display: 'flex',
    gap: '1rem',
    justifyContent: 'flex-end',
    marginTop: '1.5rem',
  },
  cancelButton: {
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
