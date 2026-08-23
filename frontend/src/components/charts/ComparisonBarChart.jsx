import { Bar } from 'react-chartjs-2';

export default function ComparisonBarChart({ labels, datasets }) {
  const chartData = {
    labels,
    datasets: datasets.map((ds) => ({
      label: ds.label,
      data: ds.data,
      backgroundColor: ds.color,
      borderRadius: 6,
      maxBarThickness: 34,
    })),
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: datasets.length > 1,
        position: 'bottom',
        labels: { color: '#5b6273', usePointStyle: true, pointStyle: 'circle', font: { family: 'Inter', size: 12 } },
      },
      tooltip: {
        backgroundColor: '#171a23',
        padding: 10,
        cornerRadius: 8,
        titleFont: { family: 'Inter', size: 12 },
        bodyFont: { family: 'Inter', size: 12, weight: '600' },
      },
    },
    scales: {
      x: {
        grid: { display: false },
        ticks: { color: '#8b93a7', font: { family: 'Inter', size: 11 } },
        border: { display: false },
      },
      y: {
        grid: { color: '#eef0f6' },
        ticks: { color: '#8b93a7', font: { family: 'Inter', size: 11 } },
        border: { display: false },
        beginAtZero: true,
      },
    },
  };

  return (
    <div style={{ height: 280 }}>
      <Bar data={chartData} options={options} />
    </div>
  );
}
