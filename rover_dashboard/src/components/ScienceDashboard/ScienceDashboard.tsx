import { useState, useEffect, useRef } from "react";
import './ScienceDashboard.css';
import ROSLIB from 'roslib';
import { Line } from 'react-chartjs-2';
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend } from 'chart.js';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend);

const CameraFeed = ({ cameraId, isMain, videoRef }: { cameraId: string; isMain?: boolean; videoRef?: React.RefObject<HTMLVideoElement | null> }) => {
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(true);
  const internalVideoRef = useRef<HTMLVideoElement>(null);
  const [rosImage, setRosImage] = useState<string | null>(null);
  const rosRef = useRef<ROSLIB.Ros | null>(null);
  const topicRef = useRef<ROSLIB.Topic | null>(null);

  const videoSources: { [key: string]: string } = {
    panoramic: '/videos/panoramic-camera.mp4',
  };

  useEffect(() => {
    console.log(`CameraFeed: Initializing for cameraId=${cameraId}, isMain=${isMain}`);
    
    if (cameraId === 'microscope' || cameraId === 'usb') {
      setLoading(true);
      setError(false);
      
      if (!rosRef.current) {
        rosRef.current = new ROSLIB.Ros({
          url: 'ws://192.168.1.91:9090'
        });

        rosRef.current.on('connection', () => {
          console.log(`ROS connected for ${cameraId} feed`);
        });

        rosRef.current.on('error', (error) => {
          console.error(`ROS connection error for ${cameraId}:`, error);
          setError(true);
          setLoading(false);
        });

        rosRef.current.on('close', () => {
          console.log(`ROS connection closed for ${cameraId}`);
          setError(true);
          setLoading(false);
        });
      }

      const topicName = cameraId === 'microscope' ? '/webcam/microscope_0/image/compressed' : '/usb_cam';
      topicRef.current = new ROSLIB.Topic({
        ros: rosRef.current,
        name: topicName,
        messageType: 'sensor_msgs/CompressedImage'
      });

      const callback = (message: ROSLIB.Message) => {
        try {
          const compressedImage = message as any;
          const imageUrl = `data:image/jpeg;base64,${compressedImage.data}`;
          setRosImage(imageUrl);
          setLoading(false);
          setError(false);
        } catch (err) {
          console.error(`Error processing ${cameraId} image:`, err);
          setError(true);
          setLoading(false);
        }
      };

      topicRef.current.subscribe(callback);

      return () => {
        if (topicRef.current) {
          topicRef.current.unsubscribe();
        }
      };
    } else {
      const videoElement = videoRef?.current || internalVideoRef.current;
      if (videoElement) {
        const source = videoSources[cameraId] || '';
        if (!source) {
          console.error(`No video source for cameraId=${cameraId}`);
          setError(true);
          setLoading(false);
          return;
        }
        videoElement.src = source;
        videoElement.play().catch((err) => {
          console.error(`Error playing video for ${cameraId}:`, err);
          setError(true);
        });
        videoElement.onloadeddata = () => {
          console.log(`Video loaded for ${cameraId}`);
          setLoading(false);
          setError(false);
        };
        videoElement.onerror = () => {
          console.error(`Video error for ${cameraId}`);
          setError(true);
          setLoading(false);
          const timeout = setTimeout(() => {
            setError(false);
            setLoading(true);
            if (videoElement) {
              videoElement.load();
              videoElement.play().catch((err) => {
                console.error(`Retry failed for ${cameraId}:`, err);
                setError(true);
              });
            }
          }, 5000);
          return () => clearTimeout(timeout);
        };
      } else {
        console.error(`No video element available for ${cameraId}`);
        setError(true);
        setLoading(false);
      }
    }

    return () => {
      if (topicRef.current) {
        topicRef.current.unsubscribe();
      }
    };
  }, [cameraId]);

  return (
    <div className={`camera-feed ${isMain ? 'main-feed' : 'secondary-feed'}`}>
      {loading && !error && (
        <div className="loading-overlay">
          <div className="spinner" />
        </div>
      )}
      {error ? (
        <div className="error-message">
          Camera feed unavailable
          <div className="retry-text">Retrying connection...</div>
        </div>
      ) : cameraId === 'microscope' || cameraId === 'usb' ? (
        rosImage ? (
          <img
            src={rosImage}
            className="camera-video"
            alt={`${cameraId} feed`}
            onError={() => setError(true)}
          />
        ) : null
      ) : (
        <video
          ref={videoRef || internalVideoRef}
          className="camera-video"
          autoPlay
          loop
          muted
          playsInline
        />
      )}
    </div>
  );
};

interface SoilNutrients {
  nitrogen: number;
  phosphorus: number;
  potassium: number;
  pH: number;
  conductivity: number;
  moisture: number;
  soilTemperature: number;
  humidity: number;
}

interface NutrientHistoryItem {
  timestamp: number;
  nitrogen: number;
  phosphorus: number;
  potassium: number;
  pH?: number;
  humidity?: number;
  gasValue?: number;
  soilTemperature?: number;
}

interface Camera {
  id: string;
  ip: string;
  authenticated: boolean;
  loading: boolean;
  error: string | null;
  streamConnected: boolean;
}

interface ChemicalValues {
  carbohydrate: number;
  protein: number;
  carbonate: number;
}

interface Sample {
  soilNutrients: SoilNutrients;
  chemicalValues: ChemicalValues;
  gasData: {
    value: number;
    status: string;
    warning: boolean;
  };
  gasHistory: { timestamp: number; value: number }[];
  nutrientHistory: NutrientHistoryItem[];
  snapshot: string | null;
  completed: boolean;
  lights: {
    nitrogen: boolean;
    phosphorus: boolean;
    potassium: boolean;
    pH: boolean;
    conductivity: boolean;
    moisture: boolean;
    soilTemperature: boolean;
    humidity: boolean;
    carbohydrate: boolean;
    protein: boolean;
    carbonate: boolean;
  };
}

interface EvaluationPopup {
  isVisible: boolean;
  message: string;
}

const evaluateSoilBehavior = (soilData: SoilNutrients): string | null => {
  if (soilData.nitrogen <= 0 && soilData.phosphorus <= 0 && soilData.potassium <= 0) {
    return null;
  }

  let evaluation = "Soil Evaluation:\n\n";
  
  if (soilData.pH < 5.5) {
    evaluation += "pH: Acidic - May limit nutrient availability\n";
  } else if (soilData.pH > 7.5) {
    evaluation += "pH: Alkaline - May affect nutrient uptake\n";
  } else if (soilData.pH > 0) {
    evaluation += "pH: Optimal - Good for most crops\n";
  }

  if (soilData.nitrogen > 0) {
    if (soilData.nitrogen < 20) {
      evaluation += "Nitrogen: Low - May cause poor plant growth\n";
    } else if (soilData.nitrogen > 50) {
      evaluation += "Nitrogen: High - Risk of nutrient burn\n";
    } else {
      evaluation += "Nitrogen: Adequate - Supports healthy growth\n";
    }
  }

  if (soilData.phosphorus > 0) {
    if (soilData.phosphorus < 15) {
      evaluation += "Phosphorus: Low - May affect root development\n";
    } else if (soilData.phosphorus > 40) {
      evaluation += "Phosphorus: High - Potential nutrient imbalance\n";
    } else {
      evaluation += "Phosphorus: Sufficient - Good for root systems\n";
    }
  }

  if (soilData.potassium > 0) {
    if (soilData.potassium < 100) {
      evaluation += "Potassium: Low - May weaken plant structure\n";
    } else if (soilData.potassium > 250) {
      evaluation += "Potassium: High - Possible salt stress\n";
    } else {
      evaluation += "Potassium: Adequate - Supports plant vigor\n";
    }
  }

  if (soilData.moisture > 0) {
    if (soilData.moisture < 20) {
      evaluation += "Moisture: Dry - Irrigation may be needed\n";
    } else if (soilData.moisture > 60) {
      evaluation += "Moisture: Wet - Risk of root rot\n";
    } else {
      evaluation += "Moisture: Optimal - Good water balance\n";
    }
  }

  if (soilData.conductivity > 0) {
    if (soilData.conductivity > 2000) {
      evaluation += "Conductivity: High - Possible salt accumulation\n";
    } else {
      evaluation += "Conductivity: Normal - Suitable for most plants\n";
    }
  }

  return evaluation;
};

// Simplified gas calibration - just returns the raw value since ROS already provides ppm
const calibrateGasValue = (value: number): number => {
  console.log(`Gas raw value: ${value}`);
  return value;
};

const getGasStatus = (value: number): { status: string; warning: boolean } => {
  console.log(`Gas status check: value=${value}`);
  if (value <= 9) {
    return { status: "Safe Air", warning: false };
  } else if (value <= 35) {
    return { status: "Low Alert", warning: true };
  } else if (value <= 200) {
    return { status: "Medium Alert", warning: true };
  } else if (value <= 800) {
    return { status: "High Danger", warning: true };
  } else {
    return { status: "Lethal", warning: true };
  }
};

const initialSample: Sample = {
  soilNutrients: { nitrogen: 0, phosphorus: 0, potassium: 0, pH: 0, conductivity: 0, moisture: 0, soilTemperature: 0, humidity: 0 },
  chemicalValues: { carbohydrate: 0, protein: 0, carbonate: 0 },
  gasData: { value: 0, status: "Safe Air", warning: false },
  gasHistory: [],
  nutrientHistory: [],
  snapshot: null,
  completed: false,
  lights: {
    nitrogen: false,
    phosphorus: false,
    potassium: false,
    pH: false,
    conductivity: false,
    moisture: false,
    soilTemperature: false,
    humidity: false,
    carbohydrate: false,
    protein: false,
    carbonate: false
  }
};

const ScienceDashboard = () => {
  const [isConnected, setIsConnected] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState("Disconnected");
  const [ros, setRos] = useState<ROSLIB.Ros | null>(null);
  const [activeCamera, setActiveCamera] = useState('usb');
  const [currentSample, setCurrentSample] = useState<'sample1' | 'sample2'>('sample1');
  const [isCollecting, setIsCollecting] = useState(true);
  const [samples, setSamples] = useState<{
    sample1: Sample;
    sample2: Sample;
  }>({
    sample1: initialSample,
    sample2: initialSample
  });
  const [evaluationPopup, setEvaluationPopup] = useState<EvaluationPopup>({
    isVisible: false,
    message: ""
  });
  const [cameras, setCameras] = useState<Camera[]>([
    {
      id: 'panoramic',
      ip: 'localhost:5000',
      authenticated: true,
      loading: false,
      error: null,
      streamConnected: true
    },
    {
      id: 'usb',
      ip: '',
      authenticated: true,
      loading: false,
      error: null,
      streamConnected: true
    },
    {
      id: 'microscope',
      ip: '',
      authenticated: true,
      loading: false,
      error: null,
      streamConnected: true
    }
  ]);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Stability tracking
  const valueBuffers = useRef<{
    sample1: { [key: string]: number[] };
    sample2: { [key: string]: number[] };
  }>({
    sample1: {
      nitrogen: [],
      phosphorus: [],
      potassium: [],
      pH: [],
      conductivity: [],
      moisture: [],
      soilTemperature: [],
      humidity: [],
      gasValue: []
    },
    sample2: {
      nitrogen: [],
      phosphorus: [],
      potassium: [],
      pH: [],
      conductivity: [],
      moisture: [],
      soilTemperature: [],
      humidity: [],
      gasValue: []
    }
  });
  const STABILITY_THRESHOLD = 0.5;
  const BUFFER_SIZE = 5;

  const checkStability = (key: string, value: number, sampleKey: 'sample1' | 'sample2'): boolean => {
    if (key === 'gas') {
      console.log(`Bypassing stability check for gas: value=${value}`);
      return true; // Skip stability check for gas values
    }
    const buffer = valueBuffers.current[sampleKey][key];
    buffer.push(value);
    if (buffer.length > BUFFER_SIZE) buffer.shift();
    if (buffer.length < BUFFER_SIZE) return false;
    const maxDiff = Math.max(...buffer) - Math.min(...buffer);
    console.log(`Stability check for ${key}: maxDiff=${maxDiff}, threshold=${STABILITY_THRESHOLD}`);
    return maxDiff <= STABILITY_THRESHOLD;
  };

  const takeSnapshot = () => {
    if (videoRef.current && canvasRef.current && activeCamera === 'panoramic') {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const imageData = canvas.toDataURL('image/jpeg');
        setSamples(prev => {
          console.log(`Snapshot taken for ${currentSample}`);
          return {
            ...prev,
            [currentSample]: {
              ...prev[currentSample],
              snapshot: imageData
            }
          };
        });
      } else {
        console.error('Failed to get canvas context for snapshot');
      }
    } else {
      console.warn(`Snapshot not taken: activeCamera=${activeCamera}, videoRef=${!!videoRef.current}, canvasRef=${!!canvasRef.current}`);
    }
  };

  const handleSampleChange = (sample: 'sample1' | 'sample2') => {
    console.log(`Switching to ${sample}`);
    setCurrentSample(sample);
  };

  const handleFinish = () => {
    setSamples(prev => {
      console.log(`Finishing collection for ${currentSample}`);
      return {
        ...prev,
        [currentSample]: {
          ...prev[currentSample],
          completed: true
        }
      };
    });
    setIsCollecting(false);
  };

  const handleRestartCollection = () => {
    setSamples(prev => {
      console.log(`Restarting collection for ${currentSample}`);
      return {
        ...prev,
        [currentSample]: {
          ...prev[currentSample],
          completed: false
        }
      };
    });
    setIsCollecting(true);
    valueBuffers.current[currentSample] = {
      nitrogen: [],
      phosphorus: [],
      potassium: [],
      pH: [],
      conductivity: [],
      moisture: [],
      soilTemperature: [],
      humidity: [],
      gasValue: []
    };
  };

  useEffect(() => {
    console.log('Initializing ROS connection');
    let rosInstance = new ROSLIB.Ros({
      url: 'ws://192.168.1.91:9090'
    });

    const connectRos = () => {
      if (rosInstance.isConnected) return;
      rosInstance.connect('ws://192.168.1.91:9090');
    };

    rosInstance.on('connection', () => {
      console.log('ROS connected');
      setIsConnected(true);
      setConnectionStatus('Connected');
    });

    rosInstance.on('error', (error) => {
      console.error('ROS connection error:', error);
      setIsConnected(false);
      setConnectionStatus('Connection Error');
    });

    rosInstance.on('close', () => {
      console.log('ROS connection closed');
      setIsConnected(false);
      setConnectionStatus('Disconnected');
      setTimeout(connectRos, 5000);
    });

    setRos(rosInstance);
    connectRos();

    return () => {
      console.log('Closing ROS connection');
      rosInstance.close();
    };
  }, []);

  useEffect(() => {
    if (!ros || !isConnected || !isCollecting || samples[currentSample].completed) {
      console.log(`Skipping ROS subscriptions: ros=${!!ros}, isConnected=${isConnected}, isCollecting=${isCollecting}, completed=${samples[currentSample].completed}`);
      return;
    }

    console.log(`Subscribing to ROS topics for ${currentSample}`);
    const topics = {
      gas: { name: '/gas', type: 'std_msgs/Float32' },
      moisture: { name: '/moisture', type: 'std_msgs/Float32' },
      nitrogen: { name: '/nitrogen', type: 'std_msgs/Float32' },
      phosphorus: { name: '/phosphorus', type: 'std_msgs/Float32' },
      potassium: { name: '/potassium', type: 'std_msgs/Float32' },
      pH: { name: '/pH', type: 'std_msgs/Float32' },
      soilTemperature: { name: '/temperature', type: 'std_msgs/Float32' },
      humidity: { name: '/humidity', type: 'std_msgs/Float32' }
    };

    const subscriptions: ROSLIB.Topic[] = [];

    const createCallback = (key: string, updateFn: (value: number) => void) => {
      return (message: ROSLIB.Message) => {
        try {
          const value = (message as any).data;
          console.log(`Received ${key} data: rawValue=${value}`);
          if (checkStability(key, value, currentSample)) {
            console.log(`Stable ${key} value for ${currentSample}: ${value}`);
            updateFn(value);
          } else {
            console.log(`Unstable ${key} value for ${currentSample}: ${value}`);
          }
        } catch (error) {
          console.error(`Error processing ${key} data for ${currentSample}:`, error);
        }
      };
    };

    Object.entries(topics).forEach(([key, { name, type }]) => {
      const topic = new ROSLIB.Topic({
        ros: ros,
        name: name,
        messageType: type
      });

      const callback = createCallback(key, (value) => {
        setSamples(prev => {
          const newSample = {
            ...prev[currentSample],
            [key === 'gas' ? 'gasData' : 'soilNutrients']: key === 'gas' ? {
              value: calibrateGasValue(value),
              ...getGasStatus(calibrateGasValue(value))
            } : {
              ...prev[currentSample].soilNutrients,
              [key]: value
            },
            [key === 'gas' ? 'gasHistory' : 'nutrientHistory']: key === 'gas' ? [
              ...prev[currentSample].gasHistory.slice(-50),
              { timestamp: Date.now(), value: calibrateGasValue(value) }
            ] : [
              ...prev[currentSample].nutrientHistory.slice(-50),
              {
                ...prev[currentSample].soilNutrients,
                [key]: value,
                timestamp: Date.now()
              }
            ]
          };
          console.log(`Updated ${currentSample} with ${key}:`, newSample);
          return {
            ...prev,
            [currentSample]: newSample
          };
        });
      });

      topic.subscribe(callback);
      subscriptions.push(topic);
    });

    return () => {
      console.log('Unsubscribing from ROS topics');
      subscriptions.forEach(topic => topic.unsubscribe());
    };
  }, [ros, isConnected, isCollecting, currentSample]);

  const toggleLight = (property: keyof Sample['lights']) => {
    setSamples(prev => {
      console.log(`Toggling light for ${currentSample}.${property}`);
      return {
        ...prev,
        [currentSample]: {
          ...prev[currentSample],
          lights: {
            ...prev[currentSample].lights,
            [property]: !prev[currentSample].lights[property]
          }
        }
      };
    });
  };

  const handleEvaluateSoil = () => {
    console.log(`Evaluating soil for ${currentSample}`);
    const evaluation = evaluateSoilBehavior(samples[currentSample].soilNutrients);
    
    if (!evaluation) {
      setEvaluationPopup({
        isVisible: true,
        message: "No valid NPK data available for evaluation"
      });
      return;
    }
    
    setEvaluationPopup({
      isVisible: true,
      message: evaluation
    });
  };

  useEffect(() => {
    const interval = setInterval(async () => {
      try {
        const statusPromises = cameras.map(async (camera) => {
          if (camera.id === 'panoramic') {
            try {
              const response = await fetch(`http://${camera.ip}/`, { mode: 'cors' });
              return {
                ...camera,
                streamConnected: response.ok
              };
            } catch (err) {
              console.error(`Camera status check failed for ${camera.id}:`, err);
              return {
                ...camera,
                streamConnected: false
              };
            }
          }
          return {
            ...camera,
            streamConnected: true
          };
        });

        const updatedCameras = await Promise.all(statusPromises);
        setCameras(updatedCameras);
      } catch (error) {
        console.error('Error checking camera statuses:', error);
      }
    }, 10000);

    return () => clearInterval(interval);
  }, [cameras]);

  const gasChartData = {
    labels: samples[currentSample].gasHistory.map((entry) => new Date(entry.timestamp).toLocaleTimeString()),
    datasets: [
      {
        label: 'CO Concentration (ppm)',
        data: samples[currentSample].gasHistory.map(entry => entry.value),
        borderColor: '#3b82f6',
        backgroundColor: 'rgba(59, 130, 246, 0.2)',
        fill: true,
        tension: 0.4,
      }
    ]
  };

  const gasChartOptions = {
    responsive: true,
    plugins: {
      legend: {
        position: 'top' as const,
      },
      title: {
        display: false,
      }
    },
    scales: {
      y: {
        beginAtZero: true,
        max: 100,
        title: {
          display: true,
          text: 'CO Concentration (ppm)'
        }
      },
      x: {
        title: {
          display: true,
          text: 'Time'
        }
      }
    }
  };

  return (
    <div className="science-dashboard">
      <canvas ref={canvasRef} style={{ display: 'none' }} />
      
      <div className="dashboard-header">
        <h1>Science Mission Dashboard</h1>
        <div className="connection-status">
          <button className={`status-button ${isConnected ? 'connected' : 'disconnected'}`}>
            {connectionStatus}
          </button>
        </div>
      </div>

      <div className="sample-controls">
        <div className="sample-selector">
          <label>Select Sample: </label>
          <select
            value={currentSample}
            onChange={(e) => handleSampleChange(e.target.value as 'sample1' | 'sample2')}
          >
            <option value="sample1">Sample 1</option>
            <option value="sample2">Sample 2</option>
          </select>
        </div>
        <button
          onClick={takeSnapshot}
          disabled={activeCamera !== 'panoramic'}
          className="control-button"
        >
          Take Snapshot
        </button>
        <button
          onClick={handleFinish}
          disabled={!isCollecting || samples[currentSample].completed}
          className="control-button"
        >
          Finish Collection
        </button>
        <button
          onClick={handleRestartCollection}
          disabled={isCollecting || !samples[currentSample].completed}
          className="control-button"
        >
          Restart Collection
        </button>
        <div className="sample-indicator">
          Current Sample: {currentSample === 'sample1' ? 'Sample 1' : 'Sample 2'}
          {samples[currentSample].completed && ' (Completed)'}
        </div>
      </div>

      {evaluationPopup.isVisible && (
        <div className="evaluation-popup">
          <h3>Soil Behavior</h3>
          <p>{evaluationPopup.message}</p>
          <button onClick={() => setEvaluationPopup({ isVisible: false, message: "" })}>
            Close
          </button>
        </div>
      )}

      <div className="main-content">
        <div className="sidebar">
          <div className="soil-properties">
            <div className="section-header">
              <h2>Soil Properties - {currentSample === 'sample1' ? 'Sample 1' : 'Sample 2'}</h2>
              <button onClick={handleEvaluateSoil} className="control-button">
                Evaluate Soil
              </button>
            </div>
            
            <div className="properties-grid">
              {(["nitrogen", "phosphorus", "potassium"] as const).map((nutrient) => (
                <div key={nutrient} className="property-item">
                  <span>
                    {nutrient.charAt(0).toUpperCase() + nutrient.slice(1)} 
                    ({nutrient === 'nitrogen' ? 'N' : nutrient === 'phosphorus' ? 'P' : 'K'})
                  </span>
                  <div className="property-value">
                    <span>{samples[currentSample].soilNutrients[nutrient]?.toFixed(1) ?? '0.0'} ppm</span>
                    <div 
                      onClick={() => toggleLight(nutrient)}
                      className={`light-indicator ${samples[currentSample].lights[nutrient] ? 'active' : ''}`}
                    >
                      {samples[currentSample].lights[nutrient] ? '✓' : '✗'}
                    </div>
                  </div>
                </div>
              ))}

              <div className="property-item">
                <span>pH Level:</span>
                <div className="property-value">
                  <span className={`ph-value ${samples[currentSample].soilNutrients.pH < 5.5 ? 'acidic' : 
                                           samples[currentSample].soilNutrients.pH > 7.5 ? 'alkaline' : 'neutral'}`}>
                    {samples[currentSample].soilNutrients.pH?.toFixed(1) ?? '0.0'}
                  </span>
                  <div 
                    onClick={() => toggleLight('pH')}
                    className={`light-indicator ${samples[currentSample].lights.pH ? 'active' : ''}`}
                  >
                    {samples[currentSample].lights.pH ? '✓' : '✗'}
                  </div>
                </div>
              </div>
              <div className="property-item">
                <span>Conductivity:</span>
                <div className="property-value">
                  <span>{samples[currentSample].soilNutrients.conductivity?.toFixed(0) ?? '0'} µS/cm</span>
                  <div 
                    onClick={() => toggleLight('conductivity')}
                    className={`light-indicator ${samples[currentSample].lights.conductivity ? 'active' : ''}`}
                  >
                    {samples[currentSample].lights.conductivity ? '✓' : '✗'}
                  </div>
                </div>
              </div>
              <div className="property-item">
                <span>Moisture:</span>
                <div className="property-value">
                  <span>{samples[currentSample].soilNutrients.moisture?.toFixed(1) ?? '0.0'}%</span>
                  <div 
                    onClick={() => toggleLight('moisture')}
                    className={`light-indicator ${samples[currentSample].lights.moisture ? 'active' : ''}`}
                  >
                    {samples[currentSample].lights.moisture ? '✓' : '✗'}
                  </div>
                </div>
              </div>
              <div className="property-item">
                <span>Soil Temp:</span>
                <div className="property-value">
                  <span>{samples[currentSample].soilNutrients.soilTemperature?.toFixed(1) ?? '0.0'}°C</span>
                  <div 
                    onClick={() => toggleLight('soilTemperature')}
                    className={`light-indicator ${samples[currentSample].lights.soilTemperature ? 'active' : ''}`}
                  >
                    {samples[currentSample].lights.soilTemperature ? '✓' : '✗'}
                  </div>
                </div>
              </div>
              <div className="property-item">
                <span>Humidity:</span>
                <div className="property-value">
                  <span>{samples[currentSample].soilNutrients.humidity?.toFixed(1) ?? '0.0'}%</span>
                  <div 
                    onClick={() => toggleLight('humidity')}
                    className={`light-indicator ${samples[currentSample].lights.humidity ? 'active' : ''}`}
                  >
                    {samples[currentSample].lights.humidity ? '✓' : '✗'}
                  </div>
                </div>
              </div>
            </div>

            <div className="chemical-composition">
              <h2>Chemical Composition</h2>
              <div className="chemical-grid">
                {(["carbohydrate", "protein", "carbonate"] as const).map((element) => (
                  <div key={element} className="chemical-item">
                    <span>{element.charAt(0).toUpperCase() + element.slice(1)}:</span>
                    <div 
                      onClick={() => toggleLight(element)}
                      className={`light-indicator ${samples[currentSample].lights[element] ? 'active' : ''}`}
                    >
                      {samples[currentSample].lights[element] ? '✓' : '✗'}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="snapshot-section">
              <h2>Snapshot</h2>
              {samples[currentSample].snapshot ? (
                <img src={samples[currentSample].snapshot} alt="Sample Snapshot" className="snapshot-image" />
              ) : (
                <p>No snapshot taken</p>
              )}
            </div>
          </div>
        </div>

        <div className="camera-section">
          <div className="main-camera-container">
            <div className="main-camera">
              <div className="camera-header">
                <span>{activeCamera.toUpperCase()}</span>
                <div className="camera-status">
                  <div className={`status-dot ${cameras.find(cam => cam.id === activeCamera)?.streamConnected ? 'live' : 'offline'}`} />
                  <span>
                    {cameras.find(cam => cam.id === activeCamera)?.streamConnected ? "LIVE" : "OFFLINE"}
                  </span>
                </div>
              </div>
              <CameraFeed cameraId={activeCamera} isMain={true} videoRef={activeCamera === 'panoramic' ? videoRef : undefined} />
            </div>
            
            <div className="gas-graph">
              <h2>Gas Sensor</h2>
              <div className="gas-value-container">
                <div className="gas-value">
                  <span className="gas-label">CO Concentration:</span>
                  <span className="gas-number">
                    {samples[currentSample].gasData.value?.toFixed(2) ?? '0.00'} ppm
                  </span>
                </div>
                <div className={`gas-status ${samples[currentSample].gasData.warning ? 'warning' : 'normal'}`}>
                  Status: {samples[currentSample].gasData.status}
                </div>
              </div>
              <div className="chart-container">
                <Line data={gasChartData} options={gasChartOptions} />
              </div>
            </div>
          </div>
          
          <div className="secondary-cameras">
            {cameras.filter(cam => cam.id !== activeCamera).map((camera) => (
              <div 
                key={camera.id}
                className={`camera-preview ${activeCamera === camera.id ? 'active' : ''}`}
                onClick={() => setActiveCamera(camera.id)}
              >
                <div className="camera-header">
                  <span>{camera.id.toUpperCase()}</span>
                  <div className="camera-status">
                    <div className={`status-dot ${camera.streamConnected ? 'live' : 'offline'}`} />
                    <span>{camera.streamConnected ? "LIVE" : "OFFLINE"}</span>
                  </div>
                </div>
                <CameraFeed cameraId={camera.id} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ScienceDashboard;