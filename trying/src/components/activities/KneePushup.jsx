import React, { useEffect, useRef, useState } from "react";
import { Pose } from "@mediapipe/pose";
import * as cam from "@mediapipe/camera_utils";
import "../../styles/Activity.css";

const ActivityRecognition = ({ onPushUpCountChange }) => {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const poseRef = useRef(null);
  const cameraRef = useRef(null);
  const [pushUpCount, setPushUpCount] = useState(0);
  const lastPushUpTime = useRef(Date.now());
  const isPushingRef = useRef(false);
  const [feedback, setFeedback] = useState("Start in the knee push-up position!");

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

        // Key landmarks for knee push-ups
        const leftElbow = getLandmark(13);
        const rightElbow = getLandmark(14);
        const leftShoulder = getLandmark(11);
        const rightShoulder = getLandmark(12);
        const leftWrist = getLandmark(15);
        const rightWrist = getLandmark(16);
        const leftKnee = getLandmark(25);
        const rightKnee = getLandmark(26);
        const leftHip = getLandmark(23);
        const rightHip = getLandmark(24);

        // Check if all necessary landmarks are visible
        if (!leftElbow || !rightElbow || !leftShoulder || !rightShoulder || 
            !leftWrist || !rightWrist || !leftKnee || !rightKnee || 
            !leftHip || !rightHip) {
          setFeedback("Ensure your upper body, arms, and knees are visible.");
          return;
        }

        // Calculate elbow angles (same as regular push-ups)
        const leftElbowAngle = calculateAngle(leftWrist, leftElbow, leftShoulder);
        const rightElbowAngle = calculateAngle(rightWrist, rightElbow, rightShoulder);
        const avgElbowAngle = (leftElbowAngle + rightElbowAngle) / 2;

        // Calculate hip-knee alignment (to verify knee push-up position)
        const leftHipKneeAngle = calculateAngle(leftHip, leftKnee, { x: leftKnee.x, y: leftKnee.y + 0.1 });
        const rightHipKneeAngle = calculateAngle(rightHip, rightKnee, { x: rightKnee.x, y: rightKnee.y + 0.1 });
        const avgKneeAngle = (leftHipKneeAngle + rightHipKneeAngle) / 2;

        // Check if user is in knee push-up position (knees on ground)
        const isKneePosition = avgKneeAngle > 70 && avgKneeAngle < 110;

        if (!isKneePosition) {
          setFeedback("Position yourself in proper knee push-up form with knees on ground.");
          return;
        }

        // Adjusted thresholds for knee push-ups
        // Knee push-ups typically have a slightly different range of motion
        const PUSH_UP_THRESHOLD_DOWN = 90;  // More conservative than regular push-ups
        const PUSH_UP_THRESHOLD_UP = 140;   // Slightly lower than regular push-ups

        if (avgElbowAngle < PUSH_UP_THRESHOLD_DOWN) {
          if (!isPushingRef.current) {
            isPushingRef.current = true;
            setFeedback("Push back up!");
          }
        } else if (avgElbowAngle > PUSH_UP_THRESHOLD_UP) {
          if (isPushingRef.current) {
            const now = Date.now();
            if (now - lastPushUpTime.current > 800) {
              setPushUpCount((prev) => prev + 1);
              lastPushUpTime.current = now;
              setFeedback("Great knee push-up! Keep going!");
            }
            isPushingRef.current = false;
          }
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
    onPushUpCountChange?.(pushUpCount);
  }, [pushUpCount, onPushUpCountChange]);

  return (
    <div className="activity-container">
      <h2 className="activity-title">Real-Time Knee Push-Up Counter</h2>
      <div className="video-container">
        <video ref={videoRef} width="640" height="480" autoPlay playsInline muted className="mirrored" />
        <canvas ref={canvasRef} width="640" height="480" className="mirrored" />
      </div>
      <div className={`feedback-container ${isPushingRef.current ? 'pushing' : 'ready'}`}>
        <h3 className="count-display">Knee Push-Ups: {pushUpCount}</h3>
        <p className={`feedback-text ${isPushingRef.current ? 'pushing' : 'ready'}`}>{feedback}</p>
      </div>
    </div>
  );
};

export default ActivityRecognition;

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
  
  // Add knee connections for knee push-ups
  drawConnection(23, 25); // Left hip to knee
  drawConnection(24, 26); // Right hip to knee
  drawConnection(25, 27); // Left knee to ankle
  drawConnection(26, 28); // Right knee to ankle
}