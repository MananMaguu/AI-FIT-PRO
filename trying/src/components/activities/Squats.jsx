import React, { useEffect, useRef, useState } from "react";
import { Pose } from "@mediapipe/pose";
import * as cam from "@mediapipe/camera_utils";
import "../../styles/Activity.css";

const ActivityRecognition = ({ onSquatCountChange }) => {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const poseRef = useRef(null);
  const cameraRef = useRef(null);
  const [squatCount, setSquatCount] = useState(0);
  const [isSquatting, setIsSquatting] = useState(false);
  const lastSquatTime = useRef(Date.now());
  const [feedback, setFeedback] = useState("Stand straight to start!");
  const isSquattingRef = useRef(false);

  useEffect(() => {
    const initializePose = async () => {
      if (!videoRef.current || !canvasRef.current) return;

      const pose = new Pose({
        locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/pose@0.5.1675469404/${file}`,
      });


      // Set options
      pose.setOptions({
        modelComplexity: 1,
        smoothLandmarks: true,
        enableSegmentation: false,
        minDetectionConfidence: 0.5,
        minTrackingConfidence: 0.5,
      });

      // Handle results
      pose.onResults((results) => {
        if (!results.poseLandmarks || !canvasRef.current) return;

        const ctx = canvasRef.current.getContext("2d");
        ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);

        // Get keypoints for squat detection
        const leftHip = results.poseLandmarks[23];
        const rightHip = results.poseLandmarks[24];
        const leftKnee = results.poseLandmarks[25];
        const rightKnee = results.poseLandmarks[26];

        const hipY = (leftHip.y + rightHip.y) / 2;
        const kneeY = (leftKnee.y + rightKnee.y) / 2;
        const verticalDistance = kneeY - hipY;

        console.log('Vertical Distance:', verticalDistance);
        console.log('Is Squatting Ref:', isSquattingRef.current);

        // Squat detection logic with refs
        if (verticalDistance > 0.15 && !isSquattingRef.current) {
          console.log("Squat DOWN Detected");
          isSquattingRef.current = true;
          setIsSquatting(true);
          setFeedback("Good! Now stand back up");
        } else if (verticalDistance < 0.08 && isSquattingRef.current) {
          const currentTime = Date.now();
          if (currentTime - lastSquatTime.current > 1000) {
            console.log("Squat UP Detected - Counting!");
            setSquatCount((prev) => prev + 1);
            lastSquatTime.current = currentTime;
            isSquattingRef.current = false;
            setIsSquatting(false);
            setFeedback("Great! Do another squat");
          }
        }

        // Draw landmarks
        results.poseLandmarks.forEach((landmark) => {
          ctx.beginPath();
          ctx.arc(
            landmark.x * canvasRef.current.width,
            landmark.y * canvasRef.current.height,
            5,
            0,
            2 * Math.PI
          );
          ctx.fillStyle = "red";
          ctx.fill();
        });

        // Draw connecting lines
        ctx.strokeStyle = '#00FF00';
        ctx.lineWidth = 2;

        // Draw lines connecting hips and knees
        ctx.beginPath();
        ctx.moveTo(leftHip.x * canvasRef.current.width, leftHip.y * canvasRef.current.height);
        ctx.lineTo(leftKnee.x * canvasRef.current.width, leftKnee.y * canvasRef.current.height);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(rightHip.x * canvasRef.current.width, rightHip.y * canvasRef.current.height);
        ctx.lineTo(rightKnee.x * canvasRef.current.width, rightKnee.y * canvasRef.current.height);
        ctx.stroke();
      });

      poseRef.current = pose;

      // Initialize Camera
      const camera = new cam.Camera(videoRef.current, {
        onFrame: async () => {
          if (poseRef.current) {
            await poseRef.current.send({ image: videoRef.current });
          }
        },
        width: 640,
        height: 480,
      });

      await camera.start();
      cameraRef.current = camera;
    };

    initializePose().catch((error) => {
      console.error("Error initializing Pose:", error);
    });

    // Cleanup function
    return () => {
      if (cameraRef.current) {
        cameraRef.current.stop();
      }
      if (poseRef.current) {
        poseRef.current.close();
      }
      cameraRef.current = null;
      poseRef.current = null;
    };
  }, []);

  useEffect(() => {
    // Update parent component when squat count changes
    onSquatCountChange?.(squatCount);
  }, [squatCount, onSquatCountChange]);

  return (
    <div className="activity-container">
      <h2 className="activity-title">Real-Time Squat Counter</h2>
      <div className="video-container">
        <video
          ref={videoRef}
          width="640"
          height="480"
          autoPlay
          playsInline
          muted
          className="mirrored"
        />
        <canvas 
          ref={canvasRef}
          width="640"
          height="480"
          className="mirrored"
        />
      </div>
      <div className={`feedback-container ${isSquatting ? 'pushing' : 'ready'}`}>
        <h3 className="count-display">Squats: {squatCount}</h3>
        <p className={`feedback-text ${isSquatting ? 'pushing' : 'ready'}`}>{feedback}</p>
      </div>
    </div>
  );
};

ActivityRecognition.defaultProps = {
  onSquatCountChange: () => {},
};

export default ActivityRecognition;