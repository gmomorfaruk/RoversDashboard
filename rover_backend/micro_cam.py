from flask import Flask, Response
from flask_cors import CORS
import cv2

app = Flask(__name__)
CORS(app, resources={r"/video_feed": {"origins": "http://localhost:3000"}})

def generate_frames():
    cap = cv2.VideoCapture(4)  # Adjust index if needed
    if not cap.isOpened():
        print("Cannot open camera")
        exit()

    while True:
        success, frame = cap.read()
        if not success:
            print("Failed to read frame")
            break
        else:
            ret, buffer = cv2.imencode('.jpg', frame)
            frame_bytes = buffer.tobytes()
            yield (b'--frame\r\n'
                   b'Content-Type: image/jpeg\r\n\r\n' + frame_bytes + b'\r\n')
    cap.release()

@app.route('/video_feed')
def video_feed():
    return Response(generate_frames(),
                    mimetype='multipart/x-mixed-replace; boundary=frame')

@app.route('/')
def index():
    return """
    <html>
    <body>
        <h2>Microscope Live Feed</h2>
        <img src="/video_feed" width="640" height="480">
    </body>
    </html>
    """

if __name__ == "__main__":
    app.run(host='0.0.0.0', port=5000, debug=True)