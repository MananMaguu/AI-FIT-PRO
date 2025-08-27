import React, { useEffect, useRef, useState } from "react";
import { Pose } from "@mediapipe/pose";
import * as cam from "@mediapipe/camera_utils";

const ActivityRecognition = ({ onBicepCurlCountChange }) => {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const poseRef = useRef(null);
  const cameraRef = useRef(null);
  const [leftRepCount, setLeftRepCount] = useState(0);
  const [rightRepCount, setRightRepCount] = useState(0);
  const lastLeftRepTime = useRef(Date.now());
  const lastRightRepTime = useRef(Date.now());
  const isLeftCurling = useRef(false);
  const isRightCurling = useRef(false);
  const [feedback, setFeedback] = useState("Start with either arm straight down!");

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

        // Constants for bicep curl detection
        const CURL_TOP_THRESHOLD = 60;      // Angle when arm is fully curled
        const CURL_BOTTOM_THRESHOLD = 150;   // Angle when arm is extended
        const MIN_REP_TIME = 500;           // Minimum time between reps in milliseconds

        // Process left arm if visible
        if (leftElbow && leftShoulder && leftWrist) {
          const leftElbowAngle = calculateAngle(leftWrist, leftElbow, leftShoulder);
          
          // Starting position (arm extended)
          if (leftElbowAngle > CURL_BOTTOM_THRESHOLD && !isLeftCurling.current) {
            isLeftCurling.current = true;
            setFeedback("Good form! Keep curling!");
          }
          // Top position (arm curled)
          else if (leftElbowAngle < CURL_TOP_THRESHOLD && isLeftCurling.current) {
            const now = Date.now();
            if (now - lastLeftRepTime.current > MIN_REP_TIME) {
              setLeftRepCount((prev) => prev + 1);
              lastLeftRepTime.current = now;
              setFeedback("Great! Lower slowly!");
            }
            isLeftCurling.current = false;
          }
        }

        // Process right arm if visible
        if (rightElbow && rightShoulder && rightWrist) {
          const rightElbowAngle = calculateAngle(rightWrist, rightElbow, rightShoulder);
          
          // Starting position (arm extended)
          if (rightElbowAngle > CURL_BOTTOM_THRESHOLD && !isRightCurling.current) {
            isRightCurling.current = true;
            setFeedback("Good form! Keep curling!");
          }
          // Top position (arm curled)
          else if (rightElbowAngle < CURL_TOP_THRESHOLD && isRightCurling.current) {
            const now = Date.now();
            if (now - lastRightRepTime.current > MIN_REP_TIME) {
              setRightRepCount((prev) => prev + 1);
              lastRightRepTime.current = now;
              setFeedback("Great! Lower slowly!");
            }
            isRightCurling.current = false;
          }
        }

        if (!leftElbow && !rightElbow) {
          setFeedback("Please ensure at least one arm is visible");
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
    const totalReps = leftRepCount + rightRepCount;
    onBicepCurlCountChange?.(totalReps);
  }, [leftRepCount, rightRepCount, onBicepCurlCountChange]);

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
      <h2>Real-Time Single-Arm Bicep Curl Counter</h2>
      <div style={{ display: "flex", gap: "20px" }}>
        <video ref={videoRef} width="640" height="480" autoPlay playsInline muted style={{ transform: "scaleX(-1)" }} />
        <canvas ref={canvasRef} width="640" height="480" style={{ transform: "scaleX(-1)" }} />
      </div>
      <div style={{ 
        marginTop: "20px", 
        padding: "10px", 
        backgroundColor: (isLeftCurling.current || isRightCurling.current) ? "#ff444433" : "#44ff4433", 
        borderRadius: "8px", 
        textAlign: "center" 
      }}>
        <div style={{ display: "flex", justifyContent: "space-around", width: "100%" }}>
          <h3>Left Arm Reps: {leftRepCount}</h3>
          <h3>Right Arm Reps: {rightRepCount}</h3>
        </div>
        <h3>Total Reps: {leftRepCount + rightRepCount}</h3>
        <p style={{ color: (isLeftCurling.current || isRightCurling.current) ? "#ff4444" : "#44ff44" }}>{feedback}</p>
      </div>
    </div>
  );
};

export default ActivityRecognition;

// Helper functions remain unchanged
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