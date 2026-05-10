import React, { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchTasks, updateTaskStatus } from '../store/slices/tasksSlice';
import toast from 'react-hot-toast';
import styles from './TasksPage.module.css';

const priorityColors = { low: '#6b7280', medium: '#ca8a04', high: '#ea580c', urgent: '#dc2626' };
const statusColors = { pending: '#6b7280', in_progress: '#2563eb', completed: '#16a34a', skipped: '#9ca3af' };

export default function TasksPage() {
  const dispatch = useDispatch();
  const { items: tasks, loading } = useSelector((state) => state.tasks);
  const { activeVisit } = useSelector((state) => state.visits);

  useEffect(() => {
    dispatch(fetchTasks({ visitId: activeVisit?.id }));
  }, [dispatch, activeVisit]);

  const handleStatusChange = async (taskId, status) => {
    const result = await dispatch(updateTaskStatus({ taskId, status }));
    if (updateTaskStatus.fulfilled.match(result)) {
      toast.success('Task updated');
    }
  };

  return (
    <div className={styles.container}>
      <h1 className={styles.title}>Tasks</h1>

      {loading ? (
        <div className={styles.loading}>Loading tasks...</div>
      ) : (
        <div className={styles.list}>
          {tasks.map((task) => (
            <div key={task.id} className={styles.card}>
              <div className={styles.cardTop}>
                <span className={styles.taskTitle}>{task.title}</span>
                <div className={styles.badges}>
                  <span className={styles.badge} style={{ color: priorityColors[task.priority], background: `${priorityColors[task.priority]}15` }}>
                    {task.priority}
                  </span>
                  <span className={styles.badge} style={{ color: statusColors[task.status], background: `${statusColors[task.status]}15` }}>
                    {task.status.replace('_', ' ')}
                  </span>
                </div>
              </div>
              {task.description && <p className={styles.desc}>{task.description}</p>}
              <div className={styles.cardBottom}>
                <span className={styles.storeName}>{task.store_name}</span>
                {task.status !== 'completed' && task.status !== 'skipped' && (
                  <div className={styles.actions}>
                    {task.status === 'pending' && (
                      <button className={styles.actionBtn} onClick={() => handleStatusChange(task.id, 'in_progress')}>
                        Start
                      </button>
                    )}
                    <button className={`${styles.actionBtn} ${styles.completeBtn}`} onClick={() => handleStatusChange(task.id, 'completed')}>
                      Complete
                    </button>
                    <button className={`${styles.actionBtn} ${styles.skipBtn}`} onClick={() => handleStatusChange(task.id, 'skipped')}>
                      Skip
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
          {!tasks.length && <div className={styles.empty}>No tasks found</div>}
        </div>
      )}
    </div>
  );
}
