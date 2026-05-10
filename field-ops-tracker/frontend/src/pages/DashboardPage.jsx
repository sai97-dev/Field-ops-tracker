import React, { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchOverview, fetchTrend } from '../store/slices/dashboardSlice';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar, Legend,
} from 'recharts';
import { format } from 'date-fns';
import styles from './DashboardPage.module.css';

function StatCard({ label, value, sub, color }) {
  return (
    <div className={styles.statCard}>
      <div className={styles.statValue} style={{ color }}>{value}</div>
      <div className={styles.statLabel}>{label}</div>
      {sub && <div className={styles.statSub}>{sub}</div>}
    </div>
  );
}

export default function DashboardPage() {
  const dispatch = useDispatch();
  const { overview, trend, loading } = useSelector((state) => state.dashboard);

  useEffect(() => {
    dispatch(fetchOverview());
    dispatch(fetchTrend(30));
  }, [dispatch]);

  const trendData = trend.map((t) => ({
    ...t,
    date: format(new Date(t.date), 'MMM d'),
  }));

  if (loading && !overview) return <div className={styles.loading}>Loading dashboard...</div>;

  return (
    <div className={styles.container}>
      <h1 className={styles.title}>Operations Overview</h1>

      {overview && (
        <>
          <div className={styles.statsGrid}>
            <StatCard label="Active Visits" value={overview.activeVisits} color="#2563eb" />
            <StatCard label="Visits Today" value={overview.todayVisits} color="#16a34a" />
            <StatCard
              label="Tasks Completed"
              value={overview.tasks?.completed ?? 0}
              sub={`${overview.tasks?.pending ?? 0} pending`}
              color="#ca8a04"
            />
            <StatCard
              label="Tasks Skipped"
              value={overview.tasks?.skipped ?? 0}
              color="#dc2626"
            />
          </div>

          <div className={styles.chartsRow}>
            <div className={styles.chartCard}>
              <h2 className={styles.chartTitle}>Visit trend (30 days)</h2>
              <ResponsiveContainer width="100%" height={220}>
                <LineChart data={trendData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Line type="monotone" dataKey="total_visits" stroke="#2563eb" name="Total" dot={false} />
                  <Line type="monotone" dataKey="completed" stroke="#16a34a" name="Completed" dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>

            <div className={styles.chartCard}>
              <h2 className={styles.chartTitle}>Top stores (7 days)</h2>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={overview.topStores} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" tick={{ fontSize: 11 }} />
                  <YAxis dataKey="name" type="category" tick={{ fontSize: 11 }} width={100} />
                  <Tooltip />
                  <Bar dataKey="visit_count" fill="#2563eb" name="Visits" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className={styles.tableCard}>
            <h2 className={styles.chartTitle}>Agent activity today</h2>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Agent</th>
                  <th>Visits today</th>
                  <th>Avg duration (min)</th>
                </tr>
              </thead>
              <tbody>
                {overview.agentActivity.map((agent) => (
                  <tr key={agent.id}>
                    <td>{agent.name}</td>
                    <td>{agent.visits_today}</td>
                    <td>{agent.avg_duration ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
