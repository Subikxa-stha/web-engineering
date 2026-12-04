import { useMemo } from 'react';
import {
  CategoryScale,
  Chart as ChartJS,
  Filler,
  Legend,
  LineElement,
  LinearScale,
  PointElement,
  Tooltip,
} from 'chart.js';
import { Line } from 'react-chartjs-2';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Filler, Tooltip, Legend);

// Demo series: deterministic pseudo-activity derived from the user list.
// In a real app this would come from an analytics endpoint.
export default function UserChart({ users }) {
  const chartData = useMemo(() => {
    const sample = users.slice(0, 7);
    return {
      labels: sample.map((user) => user.name.split(' ')[0]),
      datasets: [
        {
          label: 'Activity (demo)',
          data: sample.map((user, index) => ((user.id * 7 + index * 3) % 20) + 5),
          borderColor: '#6366f1',
          backgroundColor: 'rgba(99, 102, 241, 0.15)',
          fill: true,
          tension: 0.35,
          pointRadius: 3,
        },
      ],
    };
  }, [users]);

  const options = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        y: { beginAtZero: true, ticks: { precision: 0 } },
      },
    }),
    [],
  );

  return (
    <section className="mt-8 rounded-card border border-line bg-surface p-4" aria-label="User activity chart">
      <h2 className="mb-4 font-semibold">User activity</h2>
      <div className="h-64">
        <Line data={chartData} options={options} />
      </div>
    </section>
  );
}
