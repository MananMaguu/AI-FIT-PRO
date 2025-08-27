import React, { useEffect, useRef, useState } from "react";
import { Pose } from "@mediapipe/pose";
import * as cam from "@mediapipe/camera_utils";

const ActivityRecognition = ({ onBicepCurlCountChange }) => {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const poseRef = useRef(null);
  const cameraRef = useRef(null);
  const [repCount, setRepCount] = useState(0);
  const lastRepTime = useRef(Date.now());
  const isCurlingRef = useRef(false);
  const [feedback, setFeedback] = useState("Start with arms straight down!");

  useEffect(() => {
    const initializePose = async () => {
      if (!videoRef.current || !canvasRef.current) return;

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { width: 640, height: 480 },
        });
        videoRef.current.srcObject = stream;
      } catch (error) {
        console.error("Camera permission error:", error);
        setFeedback("Please enable camera access to use this feature");
        return;
      }

      const pose = new Pose({
        locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/pose@0.5.1675469404/${file}`,
      });

      pose.setOptions({
        modelComplexity: 1,
        smoothLandmarks: true,
        enableSegmentation: false,
        minDetectionConfidence: 0.5,
        minTrackingConfidence: 0.5,
      });

      pose.onResults((results) => {
        if (!results.poseLandmarks || !canvasRef.current) return;

        const ctx = canvasRef.current.getContext("2d");
        ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);

        drawLandmarks(ctx, results.poseLandmarks, canvasRef.current);

        const getLandmark = (index) => {
          const landmark = results.poseLandmarks[index];
          return landmark && landmark.visibility > 0.5 ? landmark : null;
        };

        // Get relevant landmarks for bicep curls
        const leftElbow = getLandmark(13);
        const rightElbow = getLandmark(14);
        const leftShoulder = getLandmark(11);
        const rightShoulder = getLandmark(12);
        const leftWrist = getLandmark(15);
        const rightWrist = getLandmark(16);

        if (!leftElbow || !rightElbow || !leftShoulder || !rightShoulder || 
            !leftWrist || !rightWrist) {
          setFeedback("Please ensure both arms are visible");
          return;
        }

        // Calculate elbow angles for both arms
        const leftElbowAngle = calculateAngle(leftWrist, leftElbow, leftShoulder);
        const rightElbowAngle = calculateAngle(rightWrist, rightElbow, rightShoulder);

        // Constants for bicep curl detection
        const CURL_TOP_THRESHOLD = 60;      // Angle when arms are fully curled
        const CURL_BOTTOM_THRESHOLD = 150;   // Angle when arms are extended
        const ANGLE_DIFFERENCE_THRESHOLD = 20; // Maximum allowed difference between arms

        // Check if both arms are performing the curl together
        const armsAreSynchronized = Math.abs(leftElbowAngle - rightElbowAngle) < ANGLE_DIFFERENCE_THRESHOLD;
        const avgElbowAngle = (leftElbowAngle + rightElbowAngle) / 2;

        // Starting position (arms extended)
        if (avgElbowAngle > CURL_BOTTOM_THRESHOLD && !isCurlingRef.current && armsAreSynchronized) {
          isCurlingRef.current = true;
          setFeedback("Curl both arms up together!");
        }
        // Top position (arms curled)
        else if (avgElbowAngle < CURL_TOP_THRESHOLD && isCurlingRef.current && armsAreSynchronized) {
          const now = Date.now();
          if (now - lastRepTime.current > 500) { // Minimum time between reps
            setRepCount((prev) => prev + 1);
            lastRepTime.current = now;
            setFeedback("Great! Lower both arms slowly!");
          }
          isCurlingRef.current = false;
        }
        // Check for unsynchronized arms
        else if (!armsAreSynchronized) {
          setFeedback("Keep both arms moving together!");
        }
      });

      poseRef.current = pose;

      try {
        const camera = new cam.Camera(videoRef.current, {
          onFrame: async () => {
            if (poseRef.current) {
              await poseRef.current.send({ image: videoRef.current });
            }
          },
          width: 640,
          height: 480,
        });

        camera.start();
        cameraRef.current = camera;
      } catch (error) {
        console.error("Camera initialization error:", error);
        setFeedback("Error starting camera.");
      }
    };

    initializePose();

    return () => {
      cameraRef.current?.stop();
      poseRef.current?.close();
    };
  }, []);

  useEffect(() => {
    onBicepCurlCountChange?.(repCount);
  }, [repCount, onBicepCurlCountChange]);

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
      <h2>Real-Time Bicep Curl Counter</h2>
      <div style={{ display: "flex", gap: "20px" }}>
        <video ref={videoRef} width="640" height="480" autoPlay playsInline muted style={{ transform: "scaleX(-1)" }} />
        <canvas ref={canvasRef} width="640" height="480" style={{ transform: "scaleX(-1)" }} />
      </div>
      <div style={{ 
        marginTop: "20px", 
        padding: "10px", 
        backgroundColor: isCurlingRef.current ? "#ff444433" : "#44ff4433", 
        borderRadius: "8px", 
        textAlign: "center" 
      }}>
        <h3>Bicep Curl Reps: {repCount}</h3>
        <p style={{ color: isCurlingRef.current ? "#ff4444" : "#44ff44" }}>{feedback}</p>
      </div>
    </div>
  );
};

export default ActivityRecognition;

// Helper functions remain the same as they were
function calculateAngle(pointA, pointB, pointC) {
  const vectorAB = { x: pointB.x - pointA.x, y: pointB.y - pointA.y };
  const vectorCB = { x: pointB.x - pointC.x, y: pointB.y - pointC.y };

  const dotProduct = vectorAB.x * vectorCB.x + vectorAB.y * vectorCB.y;
  const magnitudeAB = Math.sqrt(vectorAB.x ** 2 + vectorAB.y ** 2);
  const magnitudeCB = Math.sqrt(vectorCB.x ** 2 + vectorCB.y ** 2);

  if (magnitudeAB * magnitudeCB === 0) return 0;

  const cosTheta = dotProduct / (magnitudeAB * magnitudeCB);
  return (Math.acos(Math.min(Math.max(cosTheta, -1), 1)) * 180) / Math.PI;
}

function drawLandmarks(ctx, landmarks, canvas) {
  landmarks.forEach((landmark) => {
    ctx.beginPath();
    ctx.arc(landmark.x * canvas.width, landmark.y * canvas.height, 6, 0, 2 * Math.PI);
    ctx.fillStyle = "rgba(255, 0, 0, 0.8)";
    ctx.fill();
    ctx.strokeStyle = "white";
    ctx.lineWidth = 2;
    ctx.stroke();
  });

  const drawConnection = (startIdx, endIdx) => {
    if (landmarks[startIdx] && landmarks[endIdx]) {
      ctx.beginPath();
      ctx.moveTo(landmarks[startIdx].x * canvas.width, landmarks[startIdx].y * canvas.height);
      ctx.lineTo(landmarks[endIdx].x * canvas.width, landmarks[endIdx].y * canvas.height);
      ctx.strokeStyle = "rgba(0, 255, 0, 0.8)";
      ctx.lineWidth = 3;
      ctx.stroke();
    }
  };

  // Draw upper body connections
  drawConnection(11, 13); // Left upper arm
  drawConnection(13, 15); // Left lower arm
  drawConnection(12, 14); // Right upper arm
  drawConnection(14, 16); // Right lower arm
  drawConnection(11, 12); // Shoulders
}