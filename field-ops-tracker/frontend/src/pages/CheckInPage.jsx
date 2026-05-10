import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { checkIn, checkOut } from '../store/slices/visitsSlice';
import toast from 'react-hot-toast';
import api from '../services/api';
import styles from './CheckInPage.module.css';

export default function CheckInPage() {
  const dispatch = useDispatch();
  const { activeVisit, loading } = useSelector((state) => state.visits);

  const [stores, setStores] = useState([]);
  const [selectedStore, setSelectedStore] = useState('');
  const [notes, setNotes] = useState('');
  const [location, setLocation] = useState(null);
  const [locationError, setLocationError] = useState(null);
  const [gettingLocation, setGettingLocation] = useState(false);

  useEffect(() => {
    api.get('/stores', { params: { limit: 100 } }).then((r) => setStores(r.data.stores));
  }, []);

  const getLocation = () => {
    setGettingLocation(true);
    setLocationError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocation({ latitude: pos.coords.latitude, longitude: pos.coords.longitude });
        setGettingLocation(false);
      },
      (err) => {
        setLocationError('Unable to retrieve your location. Please enable GPS.');
        setGettingLocation(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleCheckIn = async () => {
    if (!selectedStore) return toast.error('Please select a store');
    if (!location) return toast.error('Please get your current location first');

    const result = await dispatch(checkIn({
      storeId: selectedStore,
      latitude: location.latitude,
      longitude: location.longitude,
      notes,
    }));

    if (checkIn.fulfilled.match(result)) {
      toast.success('Checked in successfully!');
      setNotes('');
    } else {
      toast.error(result.payload || 'Check-in failed');
    }
  };

  const handleCheckOut = async () => {
    if (!location) return toast.error('Please get your current location first');

    const result = await dispatch(checkOut({
      visitId: activeVisit.id,
      latitude: location.latitude,
      longitude: location.longitude,
      notes,
    }));

    if (checkOut.fulfilled.match(result)) {
      toast.success('Checked out successfully!');
      setNotes('');
    } else {
      toast.error(result.payload || 'Check-out failed');
    }
  };

  return (
    <div className={styles.container}>
      <h1 className={styles.title}>Store Check-in</h1>

      {activeVisit && (
        <div className={styles.activeVisit}>
          <div className={styles.activeLabel}>Currently checked in</div>
          <div className={styles.activeStore}>{activeVisit.store_name}</div>
        </div>
      )}

      <div className={styles.card}>
        <div className={styles.section}>
          <label className={styles.label}>Your location</label>
          <button className={styles.locationBtn} onClick={getLocation} disabled={gettingLocation}>
            {gettingLocation ? 'Getting location...' : location ? '✓ Location acquired' : '📍 Get my location'}
          </button>
          {locationError && <p className={styles.error}>{locationError}</p>}
          {location && (
            <p className={styles.locationInfo}>
              {location.latitude.toFixed(5)}, {location.longitude.toFixed(5)}
            </p>
          )}
        </div>

        {!activeVisit && (
          <div className={styles.section}>
            <label className={styles.label}>Select store</label>
            <select
              className={styles.select}
              value={selectedStore}
              onChange={(e) => setSelectedStore(e.target.value)}
            >
              <option value="">-- Choose a store --</option>
              {stores.map((s) => (
                <option key={s.id} value={s.id}>{s.name} — {s.address}</option>
              ))}
            </select>
          </div>
        )}

        <div className={styles.section}>
          <label className={styles.label}>Notes (optional)</label>
          <textarea
            className={styles.textarea}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder={activeVisit ? 'Checkout notes...' : 'Check-in notes...'}
            rows={3}
          />
        </div>

        {activeVisit ? (
          <button className={`${styles.btn} ${styles.btnDanger}`} onClick={handleCheckOut} disabled={loading}>
            {loading ? 'Processing...' : 'Check Out'}
          </button>
        ) : (
          <button className={styles.btn} onClick={handleCheckIn} disabled={loading || !location}>
            {loading ? 'Processing...' : 'Check In'}
          </button>
        )}
      </div>
    </div>
  );
}
