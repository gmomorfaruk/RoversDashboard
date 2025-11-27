from flask import Flask, Response
import threading
import cv2
import time

app = Flask(__name__)

CAMERA_URLS = {
    "1": "http://admin:admin123@192.168.1.111/cgi-bin/mjpg/video.cgi?channel=1&subtype=1",
    "2": "http://admin:admin123@192.168.1.112/cgi-bin/mjpg/video.cgi?channel=1&subtype=1",
    "3": "http://admin:admin123@192.168.1.113/cgi-bin/mjpg/video.cgi?channel=1&subtype=1",
    "4": "http://admin:admin123@192.168.1.114/cgi-bin/mjpg/video.cgi?channel=1&subtype=1",
}

frame_buffers = {}
lock = threading.Lock()

def grab_frames(cam_id, url):
    while True:
        try:
            cap = cv2.VideoCapture(url)
            if not cap.isOpened():
                print(f"[{cam_id}] ❌ Could not open stream. Retrying...")
                time.sleep(3)
                continue
            print(f"[{cam_id}] ✅ Stream opened.")
            while True:
                ret, frame = cap.read()
                if not ret:
                    print(f"[{cam_id}] ⚠️ Frame read failed.")
                    time.sleep(2)
                    break
                _, buffer = cv2.imencode('.jpg', frame)
                with lock:
                    frame_buffers[cam_id] = buffer.tobytes()
                time.sleep(0.033)  # ~30fps
        except Exception as e:
            print(f"[{cam_id}] Exception: {e}")
        finally:
            cap.release()
            time.sleep(1)

def generate_stream(cam_id):
    while True:
        with lock:
            frame = frame_buffers.get(cam_id)
        if frame:
            yield (
                b'--frame\r\n'
                b'Content-Type: image/jpeg\r\n\r\n' + frame + b'\r\n'
            )
        else:
            time.sleep(0.2)

@app.route('/stream/<cam_id>')
def stream(cam_id):
    if cam_id not in CAMERA_URLS:
        return "Camera ID not found", 404
    return Response(generate_stream(cam_id), mimetype='multipart/x-mixed-replace; boundary=frame')

if __name__ == '__main__':
    for cam_id, url in CAMERA_URLS.items():
        threading.Thread(target=grab_frames, args=(cam_id, url), daemon=True).start()
    app.run(host='0.0.0.0', port=5000, threaded=True)
