const canvas_pts = document.getElementById('editCanvas');
const ctx_pts = canvas_pts.getContext('2d');

const canvas_1 = document.getElementById('lane1Canvas');
const ctx_1 = canvas_1.getContext('2d');

const canvas_2 = document.getElementById('lane2Canvas');
const ctx_2 = canvas_2.getContext('2d');

const canvas_3 = document.getElementById('lane3Canvas');
const ctx_3 = canvas_3.getContext('2d');

const canvas_4 = document.getElementById('lane4Canvas');
const ctx_4 = canvas_4.getContext('2d');

const canvas_5 = document.getElementById('lane5Canvas');
const ctx_5 = canvas_5.getContext('2d');

var canvas;
var ctx;
var drawing = false;
var current_lane = 0;
var lanes = {}
var cords = {}
var corners = 0;

//look up table for lane label colors
const labelColors =  {1: "blue", 2: "green", 3: "orange", 4: "purple", 5: "yellow" }

function startDrawing(lane_Num){
    current_lane = lane_Num;
    drawing = true;
    corners = 0;
    setCanvas(lane_Num)
    canvas.style.visibility  = 'hidden';
}

function setCanvas(laneNum){
    switch(laneNum){
        case 1:
            canvas = canvas_1;
            ctx = ctx_1;
            break;
        case 2:
            canvas = canvas_2;
            ctx = ctx_2;
            break;
        case 3:
            canvas = canvas_3;
            ctx = ctx_3;
            break;
        case 4:
            canvas = canvas_4;
            ctx = ctx_4;
            break;
        case 5:
            canvas = canvas_5;
            ctx = ctx_5;
            break;
    }
}

function endDrawing(){
    drawing = false;
    cords = {};
    corners = 0;
    ctx_pts.clearRect(0, 0, canvas_pts.width, canvas_pts.height);
    canvas.style.visibility  = 'visible';
}

canvas_pts.addEventListener('mousedown', (e) => {
    if(drawing){
        const rect = canvas_pts.getBoundingClientRect();
        const mouseX = e.clientX - rect.left;
        const mouseY = e.clientY - rect.top;

        cords[corners] = {x: mouseX, y: mouseY};
        if(corners == 3){
            corners = 0;
        }else{
            corners++;
        }
        drawCornerPts();
    }
});
function clearLane(lane_num){
     lanes[lane_num] = [];
     setCanvas(lane_num)
     ctx.clearRect(0, 0, canvas.width, canvas.height);
     submitLanes();
}

function drawLane(){
    if(Object.keys(cords).length !== 4) {return;};

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    var points = Object.values(cords);
    var x = 0, y = 0;

    //Get average point i.e the middle
    for (var p of points) {
        x += p.x;
        y += p.y;
    }
    x /= points.length;
    y /= points.length;

    //Resort points by there angle to the center point, so the maximum sized shape can be drawn by going linearly through the list
    points.sort((a, b) => Math.atan2(a.y - y, a.x - x) - Math.atan2(b.y - y, b.x - x));
    lanes[current_lane] = points;

    //Draw lane
    setStyles(current_lane);
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    ctx.lineTo(points[1].x, points[1].y);
    ctx.lineTo(points[2].x, points[2].y);
    ctx.lineTo(points[3].x, points[3].y);
    ctx.closePath();
    ctx.stroke();
    ctx.fill();

    //add lane label
    ctx.fillStyle = labelColors[current_lane];
    ctx.font = "bold 50px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(current_lane, x, y);

    //send lane to backend
    submitLanes();
    endDrawing();
}

function drawCornerPts(){
    ctx_pts.clearRect(0, 0, canvas_pts.width, canvas_pts.height);

    for(const corner in cords){
        const point = cords[corner];
        if (point.x != null && point.y != null){
            ctx_pts.fillStyle = 'black';
            ctx_pts.beginPath();
            ctx_pts.arc(point.x , point.y, 8, 0, Math.PI * 2);
            ctx_pts.fill();
        }
    }
}

function resizeCanvas() {
      canvas_pts.width = canvas_pts.offsetWidth;
      canvas_pts.height = canvas_pts.offsetHeight;
      canvas_1.width = canvas_1.offsetWidth;
      canvas_1.height = canvas_1.offsetHeight;
      canvas_2.width = canvas_2.offsetWidth;
      canvas_2.height = canvas_2.offsetHeight;
      canvas_3.width = canvas_3.offsetWidth;
      canvas_3.height = canvas_3.offsetHeight;
      canvas_4.width = canvas_4.offsetWidth;
      canvas_4.height = canvas_4.offsetHeight;
      canvas_5.width = canvas_5.offsetWidth;
      canvas_5.height = canvas_5.offsetHeight;
      redraw(lanes);
}

async function submitLanes() {
    const lanesCopy = { ...lanes };


    lanesCopy["6"] = getDisplaySettings();


    const formData = new FormData();
    formData.append('lanes', JSON.stringify(lanesCopy));


    const response = await fetch('/', {
            method: 'POST',
            body: formData,
        });
}


function redraw(lanes_back){

    for(const num in lanes_back){
        const points = lanes_back[num];
        //if a lane is empty skip it
        if(!points || points.length === 0) continue;
        setCanvas(+num);
        setStyles(+num);
        ctx.beginPath();
        ctx.moveTo(points[0].x, points[0].y);
        ctx.lineTo(points[1].x, points[1].y);
        ctx.lineTo(points[2].x, points[2].y);
        ctx.lineTo(points[3].x, points[3].y);
        ctx.closePath();
        ctx.stroke();
        ctx.fill();
        //compute center point for lane label
        x = (points[0].x + points[1].x + points[2].x +  points[3].x) /4
        y = (points[0].y + points[1].y + points[2].y +  points[3].y) /4
        ctx.fillStyle = labelColors[num];
        ctx.font = "bold 50px Arial";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(num, x, y);
    }

}
function getDisplaySettings() {
    // Get current settings from video canvas for scaling factor
    return {
        width: canvas.width,
        height: canvas.height
    };
}

function setStyles(lane_num){
     switch(lane_num){
            case 1:
                 ctx.strokeStyle = 'blue';
                 ctx.lineWidth = 2;
                 ctx.fillStyle = 'rgba(0, 0, 255, 0.2)';
                break;
            case 2:
                ctx.strokeStyle = 'green';
                ctx.lineWidth = 2;
                ctx.fillStyle = 'rgba(0, 255, 0, 0.2)';
                break;
            case 3:
                ctx.strokeStyle = 'orange';
                ctx.lineWidth = 2;
                ctx.fillStyle = 'rgba(255, 165, 0, 0.2)';
                break;
            case 4:
                ctx.strokeStyle = 'purple';
                ctx.lineWidth = 2;
                ctx.fillStyle = 'rgba(128, 0, 128, 0.2)';
                break;
            case 5:
                ctx.strokeStyle = 'yellow';
                ctx.lineWidth = 2;
                ctx.fillStyle = 'rgba(225, 225, 0, 0.2)';
                break;
        }
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

