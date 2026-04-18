# DentalScan AI – Audit

## Overview

This project is focused on helping users capture better dental scan images using their camera. The main goal is to guide the user step by step so the images are clear and useful.

## What I Improved

The biggest change I made was improving the scanning experience. Originally, the camera view did not clearly guide the user on where to position their face. I added a visible guide that focuses on the mouth area instead of the whole face, since this is a dental scan.

I also broke the scan into 5 steps: front, left, right, upper, and lower. This makes it easier for users to follow and ensures all important angles are captured.

I added a quality indicator so the user knows if they need to adjust their position. Right now it is simulated, but it still helps guide the user during the scan.

## Technical Work

I implemented image capture using the camera and canvas. Each time the user clicks capture, the current frame is taken and uploaded using a Next.js API route. This keeps everything inside the same project and avoids needing a separate backend.

I also added a basic notification call after all 5 images are captured, and included a simple chat section so users can communicate with the clinic.

## UI Improvements

I organized the layout to make it clearer:
- The camera and guide are in the center
- Instructions and buttons are on the left
- Captured images are shown at the bottom
- Chat is on the right

This makes the interface easier to understand and use.

## Future Improvements

If I had more time, I would connect the quality indicator to real face detection instead of random values. I would also improve validation for lighting and image clarity.

## Conclusion

Overall, I focused on making the scan process easier to follow and more realistic. The app now guides the user better and includes both front-end and backend functionality.