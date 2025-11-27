import React, { useEffect, useRef, useState } from 'react';

type Camera = {
  id: string;
  name: string;
  url: string;
};

const cameras: Camera[] = [
  { id: '1', name: 'Camera 1', url: 'http://localhost:5000/stream/1' },
  { id: '2', name: 'Camera 2', url: 'http://localhost:5000/stream/2' },
  { id: '3', name: 'Camera 3', url: 'http://localhost:5000/stream/3' },
  { id: '4', name: 'Camera 4', url: 'http://localhost:5000/stream/4' },
];

type Status = {
  connected: boolean;
  lastTry: number;
  retryCount: number;
  frameRate: number;
  errorMessage: string;
  src: string;
};

const CameraDashboard: React.FC = () => {
  const [statuses, setStatuses] = useState<{ [key: string]: Status }>({});
  const frameCounters = useRef<{ [key: string]: number }>({});

  // Count frames per second
  useEffect(() => {
    const interval = setInterval(() => {
      setStatuses((prev) => {
        const updated: any = { ...prev };
        for (const cam of cameras) {
          const count = frameCounters.current[cam.id] || 0;
          updated[cam.id] = {
            ...updated[cam.id],
            frameRate: count,
            retryCount: updated[cam.id]?.connected ? 0 : (updated[cam.id]?.retryCount || 0) + 1,
            lastTry: Date.now(),
          };
          frameCounters.current[cam.id] = 0;
        }
        return updated;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  // Refresh stream src every 5 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      setStatuses((prev) => {
        const updated: any = { ...prev };
        for (const cam of cameras) {
          const newSrc = `${cam.url}?t=${Date.now()}`;
          updated[cam.id] = {
            ...updated[cam.id],
            src: newSrc,
          };
        }
        return updated;
      });
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  const handleError = (id: string) => {
    setStatuses((prev) => ({
      ...prev,
      [id]: {
        ...prev[id],
        connected: false,
        errorMessage: 'Stream disconnected or unavailable',
      },
    }));
  };

  const handleLoad = (id: string) => {
    frameCounters.current[id] = (frameCounters.current[id] || 0) + 1;
    setStatuses((prev) => ({
      ...prev,
      [id]: {
        ...prev[id],
        connected: true,
        errorMessage: '',
      },
    }));
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 to-black text-white p-8 font-sans">
      <h1 className="text-4xl font-bold text-center text-blue-400 drop-shadow mb-10">
        🚀 Mars Rover Camera Dashboard
      </h1>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
        {cameras.map((camera) => {
          const status = statuses[camera.id] || {
            connected: true,
            retryCount: 0,
            frameRate: 0,
            lastTry: 0,
            errorMessage: '',
            src: `${camera.url}?t=${Date.now()}`,
          };

          return (
            <div
              key={camera.id}
              className="bg-gray-800 border border-gray-700 rounded-2xl p-4 shadow-2xl flex flex-col items-center relative hover:shadow-blue-500/40 transition duration-300"
            >
              <h2 className="text-xl font-semibold mb-2 text-white tracking-wide">
                {camera.name}
              </h2>
              <div className="w-full h-72 relative">
                <img
                  src={status.src}
                  alt={camera.name}
                  className="w-full h-72 object-cover border-2 border-blue-700 rounded-xl shadow-md"
                  onError={() => handleError(camera.id)}
                  onLoad={() => handleLoad(camera.id)}
                />
                {!status.connected && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-black bg-opacity-80 rounded-xl text-red-400 px-3 text-center">
                    <p className="font-bold text-lg">❌ {status.errorMessage}</p>
                    <p className="text-yellow-400 mt-1 text-sm">
                      Retrying... Attempt #{status.retryCount}
                    </p>
                  </div>
                )}
              </div>
              <div className="mt-3 text-sm text-gray-300">
                Frame Rate:{' '}
                <span
                  className={`${
                    status.frameRate > 0 ? 'text-green-400' : 'text-red-400'
                  } font-semibold`}
                >
                  {status.frameRate} fps
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default CameraDashboard;
