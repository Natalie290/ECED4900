from flask import Blueprint, Response
import os
from flask import request, render_template
from werkzeug.utils import secure_filename
from .objectDetection import runModel, updateRegions, stop_model
from . import settings
import json

views = Blueprint('views', __name__)
base = os.path.dirname(__file__)


@views.route('/', methods=['GET', 'POST'])
def homepage():
    if request.method == 'POST':
        if 'videoFile' in request.files:
            settings.filename = save_upload('videoFile')
        if 'detectionClasses' in request.form:
            setSelectedClasses(request.form)
        if 'detectionConfidence' in request.form:
            settings.confidence = (float(request.form.get('detectionConfidenceRange')) / 100)
        if 'lanes' in request.form:
            setDetectionLanes(request.form)

    return render_template("home.html", filename=settings.filename, selected_classes = settings.selected_classes, confidence=settings.confidence, lanes= settings.lanes)

@views.route('/statistics')
def statistics():
    return render_template("statistics.html")


@views.route('/video_feed/<filename>')
def video_feed(filename):

    stop_model()

    filepath = os.path.join(base, "static/uploads", filename)
    return Response(runModel(filepath),
                    mimetype='multipart/x-mixed-replace; boundary=frame')


def save_upload(field_name: str) -> str:
    """
    Saves an uploaded file from a Flask request and returns the filename.
    """
    uploaded_file = request.files[field_name]
    filename = secure_filename(uploaded_file.filename)
    filepath = os.path.join(base, "static/uploads", filename)
    uploaded_file.save(filepath)

    return filename

def setSelectedClasses(form):
    """
       Sets the Selected Classes array to values checked on the App
    """
    #Clear Old Array
    settings.selected_classes.clear()

    #Append new values based on boxes checked
    if 'objectPeople' in form:
        settings.selected_classes.append(settings.people)
    if 'objectCar' in form:
        settings.selected_classes.append(settings.cars)
    if 'objectBike' in form:
        settings.selected_classes.append(settings.motorBikes)
    if 'objectTruck' in form:
        settings.selected_classes.append(settings.trucks)
    print(settings.selected_classes)
    return

def setDetectionLanes(form):
    """
    Extracts lane data (1–5) and display settings (6) from JSON,
    and stores them in global settings.
    """
    try:
        raw_data = json.loads(request.form.get('lanes', '{}'))
    except Exception as e:
        return

    # Extract display settings (slot 6)
    if "6" in raw_data:
        display = raw_data.pop("6")
        displayWidth = display.get("width", 0)
        displayHeight = display.get("height", 0)

    # The remaining keys (1–5) are lane definitions
    settings.lanes = raw_data

     #Update global regions
    updateRegions(displayHeight, displayWidth, settings.lanes)

