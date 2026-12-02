# Reference:
# This implementation is based on the YOLOv8 Region Counter example provided by LearnOpenCV.
# Source: https://github.com/spmallick/learnopencv/blob/master/YOLOv8-Object-Tracking-and-Counting-with-OpenCV/yolov8_region_counter.py#L169

from . import settings
from collections import defaultdict
from pathlib import Path
import cv2
import numpy as np
from shapely.geometry import Polygon
from shapely.geometry.point import Point
from ultralytics import YOLO
from ultralytics.utils.plotting import Annotator, colors
import logging

# Create log directory
log_dir = Path(__file__).parent / "logs"
log_dir.mkdir(exist_ok=True)

# Create a separate logger for detections
det_logger = logging.getLogger("detections")
det_logger.setLevel(logging.INFO)

# File handler for detections
file_handler = logging.FileHandler(log_dir / "detections.log", mode='w')
file_handler.setFormatter(logging.Formatter("%(asctime)s - %(message)s"))
det_logger.addHandler(file_handler)

model = YOLO("yolov8n.pt")
device="cpu"

track_history = defaultdict(list)


current_region = None
frame_width = 0
frame_height = 0

stop = False

# Initialize 5 regions, polygon set to None
counting_regions = [
    {"name": f"Lane {i+1}", "Polygon": None, "counts": 0}
    for i in range(5)
]
line_thickness=2
track_thickness = 2

def runModel(filepath):
    global frame_width, frame_height
    vid_frame_count = 0
    stop = False

    #Check file path
    if not Path(filepath).exists():
        raise FileNotFoundError(f"Source path '{filepath}' does not exist.")

    #Setup model
    model.to("cuda") if device == "0" else model.to("cpu")
    names = model.model.names

    #Input Video Setup
    videocapture = cv2.VideoCapture(filepath)
    frame_width, frame_height = int(videocapture.get(3)), int(videocapture.get(4))

    # initialize a set per region to track counted objects ---
    region_object_counts = [set() for _ in counting_regions]

    #Process input video
    while videocapture.isOpened():

        # Kill video if a new file was uploaded
        if stop:
            return

        success, frame = videocapture.read()
        if not success:
            break
        vid_frame_count += 1

        # Set Up frame annotator to draw boxes
        annotator = Annotator(frame, line_width=line_thickness, example=str(names))

        #Extract the detections using params in settings.py
        results = model.track(frame, persist=True, classes = settings.selected_classes, conf= settings.confidence)

        #Get location and type of each detection within the entire frame
        if results[0].boxes.id is not None:
            boxes = results[0].boxes.xyxy.cpu()
            track_ids = results[0].boxes.id.int().cpu().tolist()
            clss = results[0].boxes.cls.cpu().tolist()
            confidences = results[0].boxes.conf.cpu().tolist()

            #Process each detection
            for box, track_id, cls, confidence in zip(boxes, track_ids, clss, confidences):
                # Calculate the center of each detection box
                bbox_center = (box[0] + box[2]) / 2, (box[1] + box[3]) / 2

                # Determine if the center is in the bounding boxes
                for i, region in enumerate(counting_regions):
                    if region["Polygon"] is None:
                        continue  # skip until region is set
                    if region["Polygon"].contains(Point(bbox_center[0], bbox_center[1])):

                        # Draw bounding box on detections within region (always)
                        annotator.box_label(box, str(names[cls]), color=colors(cls, True))


                        # Count each object only once per region 
                        if track_id not in region_object_counts[i]:
                            region["counts"] += 1
                            region_object_counts[i].add(track_id)
                            class_name = names[int(cls)]
                            # !!confidence = conf[init(cls)]
                            det_logger.info(f"[{region['name']}] Detected: {class_name}, Count = {region['counts']}") # !!Confidence = {conf}...



        # Encode the annotated frame to JPEG and yield for streaming
        annotated_frame = annotator.result()
        _, buffer = cv2.imencode(".jpg", annotated_frame)
        yield (
            b"--frame\r\nContent-Type: image/jpeg\r\n\r\n" +
            buffer.tobytes() +
            b"\r\n"
        )


#Update the regions based on what was set on the UI
def updateRegions(ui_height, ui_width, ui_lanes):

    scale_x = frame_width / ui_width
    scale_y = frame_height / ui_height

    for lane_index_str, points in ui_lanes.items():
        lane_index = int(lane_index_str) - 1  # lanes are 1-indexed from UI
        if lane_index < 0 or lane_index >= 5:
            continue  # ignore extra lanes

        # Scale points to video coordinates
        video_points = [(p['x'] * scale_x, p['y'] * scale_y) for p in points]

        # Create Shapely Polygon
        poly = Polygon(video_points)

        # Update the existing slot
        counting_regions[lane_index]["Polygon"] = poly
        counting_regions[lane_index]["counts"] = 0  # reset counts if desired

def stop_model():
    global stop
    stop = True
