import { Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  TimeScale
} from 'chart.js';

// Register ChartJS components
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  TimeScale
);

interface TemperatureData {
  temp: number;
  time: string;
}

interface TemperatureGraphProps {
  temperatureHistory: TemperatureData[];
}

export const TemperatureGraph = ({ temperatureHistory }: TemperatureGraphProps) => {
  if (temperatureHistory.length === 0) {
    return <div className="text-center py-4 text-secondary">No temperature data yet</div>;
  }

  const data = {
    labels: temperatureHistory.map(item => item.time),
    datasets: [{
      label: 'Temperature (°C)',
      data: temperatureHistory.map(item => item.temp),
      borderColor: 'rgb(75, 192, 192)',
      backgroundColor: 'rgba(75, 192, 192, 0.2)',
      tension: 0.1,
      pointRadius: 4,
      pointBackgroundColor: 'rgb(75, 192, 192)'
    }]
  };

  const options = {
    responsive: true,
    plugins: {
      legend: {
        position: 'top' as const,
        labels: {
          color: '#ffffff'
        }
      },
    },
    scales: {
      x: {
        ticks: {
          color: '#aaaaaa'
        },
        grid: {
          color: 'rgba(255, 255, 255, 0.1)'
        }
      },
      y: {
        ticks: {
          color: '#aaaaaa'
        },
        grid: {
          color: 'rgba(255, 255, 255, 0.1)'
        }
      }
    },
    maintainAspectRatio: false
  };

  return (
    <div style={{ height: '200px', backgroundColor: 'rgba(0, 0, 0, 0.2)', borderRadius: '8px', padding: '10px' }}>
      <Line data={data} options={options} />
    </div>
  );
};