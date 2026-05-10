import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchVisits } from '../store/slices/visitsSlice';
import { format } from 'date-fns';
import styles from './VisitsPage.module.css';

const statusColors = {
  checked_in: '#2563eb',
  completed: '#16a34a',
  abandoned: '#dc2626',
};

export default function VisitsPage() {
  const dispatch = useDispatch();
  const { items: visits, total, loading } = useSelector((state) => state.visits);
  const [filters, setFilters] = useState({ status: '', page: 1 });

  useEffect(() => {
    dispatch(fetchVisits(filters));
  }, [dispatch, filters]);

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h1 className={styles.title}>Store Visits</h1>
        <span className={styles.count}>{total} total</span>
      </div>

      <div className={styles.filters}>
        <select
          className={styles.select}
          value={filters.status}
          onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value, page: 1 }))}
        >
          <option value="">All statuses</option>
          <option value="checked_in">Checked in</option>
          <option value="completed">Completed</option>
          <option value="abandoned">Abandoned</option>
        </select>
      </div>

      {loading ? (
        <div className={styles.loading}>Loading visits...</div>
      ) : (
        <div className={styles.table}>
          <div className={styles.tableHeader}>
            <span>Agent</span>
            <span>Store</span>
            <span>Check-in time</span>
            <span>Duration</span>
            <span>Status</span>
          </div>
          {visits.map((v) => (
            <div key={v.id} className={styles.row}>
              <span className={styles.agent}>{v.agent_name}</span>
              <span>{v.store_name}</span>
              <span className={styles.date}>
                {format(new Date(v.check_in_time), 'MMM d, h:mm a')}
              </span>
              <span>{v.duration_minutes ? `${Math.round(v.duration_minutes)} min` : '—'}</span>
              <span
                className={styles.badge}
                style={{ color: statusColors[v.status], background: `${statusColors[v.status]}15` }}
              >
                {v.status.replace('_', ' ')}
              </span>
            </div>
          ))}
          {!visits.length && <div className={styles.empty}>No visits found</div>}
        </div>
      )}
    </div>
  );
}
