from flask import Flask, Response, jsonify
import cv2
from threading import Lock
from flask_cors import CORS
import time
import logging
from typing import Dict, Optional

app = Flask(__name__)
CORS(app)

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Camera configurations
CAMERAS: Dict[str, dict] = {
    'camera111': {
        'url': 'rtsp://admin:admin123@192.168.1.111:554/cam/realmonitor?channel=1&subtype=1',
        'lock': Lock(),
        'cap': None,
        'active': False,
        'last_active': None
    },
    'camera114': {
        'url': 'rtsp://admin:admin123@192.168.1.114:554/cam/realmonitor?channel=1&subtype=0',
        'lock': Lock(),
        'cap': None,
        'active': False,
        'last_active': None
    }
}

def init_camera(camera_id: str) -> Optional[cv2.VideoCapture]:
    """Initialize or reuse camera connection"""
    camera = CAMERAS[camera_id]
    with camera['lock']:
        if camera['cap'] is not None and camera['cap'].isOpened():
            return camera['cap']
        
        try:
            cap = cv2.VideoCapture(camera['url'], cv2.CAP_FFMPEG)
            cap.set(cv2.CAP_PROP_OPEN_TIMEOUT_MSEC, 5000)
            cap.set(cv2.CAP_PROP_READ_TIMEOUT_MSEC, 5000)
            cap.set(cv2.CAP_PROP_FPS, 15)
            cap.set(cv2.CAP_PROP_BUFFERSIZE, 2)
            
            if not cap.isOpened():
                logger.error(f"Failed to open {camera_id} camera")
                return None
            
            ret, _ = cap.read()
            if not ret:
                logger.error(f"Failed to read initial frame from {camera_id}")
                cap.release()
                return None
            
            camera['cap'] = cap
            camera['active'] = True
            camera['last_active'] = time.time()
            logger.info(f"Initialized {camera_id} camera")
            return cap
            
        except Exception as e:
            logger.error(f"Error initializing {camera_id}: {str(e)}")
            if 'cap' in locals():
                cap.release()
            return None

def generate_frames(camera_id: str):
    """Generate frames efficiently"""
    max_retries = 3
    retry_delay = 2
    
    for attempt in range(max_retries):
        cap = init_camera(camera_id)
        if cap is None:
            if attempt < max_retries - 1:
                logger.warning(f"Retry {attempt + 1}/{max_retries} for {camera_id}")
                time.sleep(retry_delay)
                continue
            else:
                logger.error(f"Max retries reached for {camera_id}")
                break

        while True:
            try:
                with CAMERAS[camera_id]['lock']:
                    if not cap or not cap.isOpened():
                        logger.warning(f"Camera {camera_id} closed")
                        break
                    success, frame = cap.read()
                    if not success:
                        logger.warning(f"Failed to read frame from {camera_id}")
                        break
                
                CAMERAS[camera_id]['last_active'] = time.time()
                frame = cv2.resize(frame, (640, 480), interpolation=cv2.INTER_NEAREST)
                ret, buffer = cv2.imencode('.jpg', frame, [int(cv2.IMWRITE_JPEG_QUALITY), 60])
                
                if not ret:
                    continue
                
                yield (b'--frame\r\n'
                       b'Content-Type: image/jpeg\r\n\r\n' + buffer.tobytes() + b'\r\n')
                time.sleep(0.05)
            
            except Exception as e:
                logger.error(f"Error in frame generation for {camera_id}: {str(e)}")
                break

        with CAMERAS[camera_id]['lock']:
            if cap is not None:
                cap.release()
            CAMERAS[camera_id]['cap'] = None
            CAMERAS[camera_id]['active'] = False
        
        if attempt < max_retries - 1:
            time.sleep(retry_delay)

@app.route('/api/cameras/<camera_id>')
def video_feed(camera_id: str):
    """Video streaming route"""
    if camera_id not in CAMERAS:
        return jsonify({"error": "Camera not found"}), 404
    
    try:
        return Response(
            generate_frames(camera_id),
            mimetype='multipart/x-mixed-replace; boundary=frame',
            headers={'Cache-Control': 'no-cache', 'X-Camera-Status': 'active' if CAMERAS[camera_id]['active'] else 'inactive'}
        )
    except Exception as e:
        logger.error(f"Error generating feed for {camera_id}: {str(e)}")
        return jsonify({"error": "Internal server error"}), 500

@app.route('/api/cameras/<camera_id>/status')
def camera_status(camera_id: str):
    """Check camera status"""
    if camera_id not in CAMERAS:
        return jsonify({"error": "Camera not found"}), 404
    
    camera = CAMERAS[camera_id]
    status = {"camera_id": camera_id, "active": camera['active'], "last_active": camera['last_active'], "url": camera['url']}
    if camera['active'] and camera['last_active'] and (time.time() - camera['last_active'] > 30):
        status['active'] = False
        camera['active'] = False
        logger.warning(f"Marking {camera_id} as inactive due to timeout")
    
    return jsonify(status)

@app.route('/api/cameras/status')
def all_camera_status():
    """Get status of all cameras"""
    statuses = {camera_id: {"active": cam['active'], "last_active": cam['last_active']} for camera_id, cam in CAMERAS.items()}
    return jsonify(statuses)

def cleanup():
    """Release all camera resources"""
    for camera_id, camera in CAMERAS.items():
        with camera['lock']:
            if camera['cap'] is not None and camera['cap'].isOpened():
                camera['cap'].release()
                camera['cap'] = None
                camera['active'] = False
                logger.info(f"Cleaned up {camera_id}")

if __name__ == '__main__':
    try:
        app.run(host='0.0.0.0', port=5000, threaded=True)
    except KeyboardInterrupt:
        logger.info("Shutting down...")
    except Exception as e:
        logger.error(f"Server error: {str(e)}")
    finally:
        cleanup()