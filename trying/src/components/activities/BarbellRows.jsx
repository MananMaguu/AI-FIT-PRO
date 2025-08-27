import React, { useEffect, useRef, useState } from "react";
import { Pose } from "@mediapipe/pose";
import * as cam from "@mediapipe/camera_utils";

const ActivityRecognition = ({ onCountChange }) => {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const poseRef = useRef(null);
  const cameraRef = useRef(null);
  const [repCount, setRepCount] = useState(0);
  const lastRepTime = useRef(Date.now());
  const isExercisingRef = useRef(false);
  const [feedback, setFeedback] = useState("Start your exercise!");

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
        locateFile: (file) => {
          return `https://cdn.jsdelivr.net/npm/@mediapipe/pose/${file}`;
        }
      });

      pose.setOptions({
        modelComplexity: 1,
        smoothLandmarks: true,
        enableSegmentation: false,
        smoothSegmentation: true,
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

        // Get relevant landmarks for Barbell Row
        const leftElbow = getLandmark(13);
        const rightElbow = getLandmark(14);
        const leftShoulder = getLandmark(11);
        const rightShoulder = getLandmark(12);
        const leftWrist = getLandmark(15);
        const rightWrist = getLandmark(16);
        const leftHip = getLandmark(23);
        const rightHip = getLandmark(24);

        if (!leftElbow || !rightElbow || !leftShoulder || !rightShoulder || 
            !leftWrist || !rightWrist || !leftHip || !rightHip) {
          setFeedback("Please ensure your full upper body is visible");
          return;
        }

        // Calculate torso angle (should be bent forward for rows)
        const leftTorsoAngle = calculateAngle(leftShoulder, leftHip, { x: leftHip.x, y: leftHip.y + 0.3 });
        const rightTorsoAngle = calculateAngle(rightShoulder, rightHip, { x: rightHip.x, y: rightHip.y + 0.3 });
        const avgTorsoAngle = (leftTorsoAngle + rightTorsoAngle) / 2;

        // Calculate arm angles for both sides
        const leftElbowAngle = calculateAngle(leftWrist, leftElbow, leftShoulder);
        const rightElbowAngle = calculateAngle(rightWrist, rightElbow, rightShoulder);
        const avgElbowAngle = (leftElbowAngle + rightElbowAngle) / 2;

        // Thresholds for Barbell Row detection (reduced range of motion)
        const TORSO_THRESHOLD = 135; // Torso should be bent forward (around 45 degrees from vertical)
        const BOTTOM_ELBOW_THRESHOLD = 140; // Arms extended downward (reduced from 150)
        const TOP_ELBOW_THRESHOLD = 120; // Arms pulled up (increased from 100)

        // Check if torso is properly positioned for barbell row
        if (avgTorsoAngle < TORSO_THRESHOLD) {
          setFeedback("Bend forward more at your hips!");
          return;
        }

        // Check if arms are extended (starting position)
        if (avgElbowAngle > BOTTOM_ELBOW_THRESHOLD && !isExercisingRef.current) {
          isExercisingRef.current = true;
          setFeedback("Pull the bar toward your chest!");
        }
        // Check if arms are pulled up (barbell row completed)
        else if (avgElbowAngle < TOP_ELBOW_THRESHOLD && isExercisingRef.current) {
          const now = Date.now();
          if (now - lastRepTime.current > 800) { // Reduced from 1000ms to 800ms
            setRepCount((prev) => prev + 1);
            lastRepTime.current = now;
            setFeedback("Great! Lower the bar with control!");
          }
          isExercisingRef.current = false;
        }
      });

      poseRef.current = pose;

      const camera = new cam.Camera(videoRef.current, {
        onFrame: async () => {
          if (poseRef.current && videoRef.current) {
            await poseRef.current.send({ image: videoRef.current });
          }
        },
        width: 640,
        height: 480,
      });

      camera.start()
        .then(() => {
          console.log("Camera started successfully");
        })
        .catch((error) => {
          console.error("Error starting camera:", error);
          setFeedback("Error starting camera");
        });

      cameraRef.current = camera;
    };

    initializePose();

    return () => {
      if (cameraRef.current) {
        cameraRef.current.stop();
      }
      if (poseRef.current) {
        poseRef.current.close();
      }
    };
  }, []);

  useEffect(() => {
    onCountChange?.(repCount);
  }, [repCount, onCountChange]);

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
      <h2>Real-Time Barbell Row Counter</h2>
      <div style={{ display: "flex", gap: "20px" }}>
        <video 
          ref={videoRef} 
          width="640" 
          height="480" 
          autoPlay 
          playsInline 
          muted 
          style={{ transform: "scaleX(-1)" }} 
        />
        <canvas 
          ref={canvasRef} 
          width="640" 
          height="480" 
          style={{ transform: "scaleX(-1)" }} 
        />
      </div>
      <div style={{ 
        marginTop: "20px", 
        padding: "10px", 
        backgroundColor: isExercisingRef.current ? "#ff444433" : "#44ff4433", 
        borderRadius: "8px", 
        textAlign: "center" 
      }}>
        <h3>Barbell Row Reps: {repCount}</h3>
        <p style={{ color: isExercisingRef.current ? "#ff4444" : "#44ff44" }}>{feedback}</p>
      </div>
    </div>
  );
};

export default ActivityRecognition;

// Helper functions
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
  drawConnection(11, 23); // Left shoulder to hip
  drawConnection(12, 24); // Right shoulder to hip
  drawConnection(23, 24); // Hip line
}