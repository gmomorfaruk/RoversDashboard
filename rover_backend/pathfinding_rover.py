from PIL import Image
import numpy as np
from pathfinding.core.grid import Grid
from pathfinding.finder.a_star import AStarFinder
from flask import Flask, request, jsonify
import os

app = Flask(__name__)

# Function to load and process the image
def load_image_and_create_grid(image_path, threshold=128):
    # Load the image and convert to grayscale
    img = Image.open(image_path).convert('L')  # Grayscale
    img_array = np.array(img)

    # Create a binary grid: 1 for walkable (light areas), 0 for obstacles (dark areas)
    # Adjust threshold based on your image (e.g., water might be darker)
    grid = np.where(img_array > threshold, 1, 0)
    return grid

# Function to map geographic coordinates to image pixels
def coords_to_pixels(lat, lng, image_bounds, image_size):
    # image_bounds: [[lat_min, lng_min], [lat_max, lng_max]]
    # image_size: (width, height) in pixels
    lat_min, lng_min = image_bounds[0]
    lat_max, lng_max = image_bounds[1]
    width, height = image_size

    # Normalize coordinates to [0, 1] range
    lat_norm = (lat - lat_min) / (lat_max - lat_min)
    lng_norm = (lng - lng_min) / (lng_max - lng_min)

    # Map to pixel coordinates
    x = int(lng_norm * width)
    y = int((1 - lat_norm) * height)  # Invert y-axis (image coords start from top)
    return x, y

# Function to map pixel coordinates back to geographic coordinates
def pixels_to_coords(x, y, image_bounds, image_size):
    lat_min, lng_min = image_bounds[0]
    lat_max, lng_max = image_bounds[1]
    width, height = image_size

    # Normalize pixel coordinates to [0, 1]
    x_norm = x / width
    y_norm = 1 - (y / height)  # Invert y-axis

    # Map back to geographic coordinates
    lat = lat_min + y_norm * (lat_max - lat_min)
    lng = lng_min + x_norm * (lng_max - lng_min)
    return lat, lng

# API endpoint to generate path
@app.route('/generate_path', methods=['POST'])
def generate_path():
    data = request.get_json()
    start_lat = data['start']['lat']
    start_lng = data['start']['lng']
    end_lat = data['end']['lat']
    end_lng = data['end']['lng']
    image_bounds = data['imageBounds']  # [[lat_min, lng_min], [lat_max, lng_max]]

    # Path to rover_map.png (adjust as needed)
    image_path = "path/to/rover_map.png"  # Update this path
    if not os.path.exists(image_path):
        return jsonify({"error": "Image file not found"}), 404

    # Load image and create grid
    img = Image.open(image_path)
    grid_data = load_image_and_create_grid(image_path, threshold=128)  # Adjust threshold as needed
    grid = Grid(matrix=grid_data)

    # Convert geographic coordinates to pixel coordinates
    image_size = img.size  # (width, height)
    start_x, start_y = coords_to_pixels(start_lat, start_lng, image_bounds, image_size)
    end_x, end_y = coords_to_pixels(end_lat, end_lng, image_bounds, image_size)

    # Ensure coordinates are within bounds
    start_x = max(0, min(start_x, grid_data.shape[1] - 1))
    start_y = max(0, min(start_y, grid_data.shape[0] - 1))
    end_x = max(0, min(end_x, grid_data.shape[1] - 1))
    end_y = max(0, min(end_y, grid_data.shape[0] - 1))

    # Set start and end nodes
    start_node = grid.node(start_x, start_y)
    end_node = grid.node(end_x, end_y)

    # Find path using A*
    finder = AStarFinder()
    path, _ = finder.find_path(start_node, end_node, grid)

    if not path:
        return jsonify({"error": "No path found"}), 400

    # Convert path back to geographic coordinates
    path_coords = []
    for x, y in path:
        lat, lng = pixels_to_coords(x, y, image_bounds, image_size)
        path_coords.append({"lat": lat, "lng": lng, "timestamp": data['start']['timestamp']})

    return jsonify({"path": path_coords})

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True)