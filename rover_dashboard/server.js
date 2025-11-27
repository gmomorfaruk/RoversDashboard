import express from 'express';
import { SerialPort } from 'serialport';
import cors from 'cors';

const app = express();
app.use(cors());

// Update with your actual port
const port = new SerialPort({ 
  path: '/dev/ttyACM0', 
  baudRate: 9600 
});

let latestData = {};

port.on('data', (data) => {
  try {
    const str = data.toString().trim();
    if (str.startsWith('{') && str.endsWith('}')) {
      latestData = JSON.parse(str);
      console.log("Received:", latestData);
    }
  } catch (err) {
    console.error("Error parsing serial data:", err);
  }
});

app.get('/soil-data', (req, res) => {
  res.json(latestData);
});

const PORT = 3001;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});