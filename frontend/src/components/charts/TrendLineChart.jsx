import { Line } from 'react-chartjs-2';

export default function TrendLineChart({ labels, data, label, color = '#ff4d5e', suffix = '' }) {
  const chartData = {
    labels,
    datasets: [
      {
        label,
        data,
        borderColor: color,
        backgroundColor: `${color}22`,
        pointRadius: labels.length > 20 ? 0 : 3,
        pointBackgroundColor: color,
        pointBorderColor: '#fff',
        pointBorderWidth: 1.5,
        tension: 0.35,
        fill: true,
        borderWidth: 2.5,
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: '#171a23',
        padding: 10,
        cornerRadius: 8,
        titleFont: { family: 'Inter', size: 12 },
        bodyFont: { family: 'Inter', size: 12, weight: '600' },
        callbacks: {
          label: (ctx) => `${ctx.parsed.y}${suffix} ${label}`,
        },
      },
    },
    scales: {
      x: {
        grid: { display: false },
        ticks: { color: '#8b93a7', font: { family: 'Inter', size: 11 }, maxRotation: 0, autoSkip: true, maxTicksLimit: 8 },
        border: { display: false },
      },
      y: {
        grid: { color: '#eef0f6' },
        ticks: { color: '#8b93a7', font: { family: 'Inter', size: 11 } },
        border: { display: false },
      },
    },
  };

  return (
    <div style={{ height: 260 }}>
      <Line data={chartData} options={options} />
    </div>
  );
}
