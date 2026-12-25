# Hillsborough Home

A walk through the first floor of 178 Beekman Lane, Hillsborough, NJ, as it was in the summer of 1992. Rebuilt from home videos. It runs in the browser with three.js, on a computer or a phone.

**https://dbilenkin.github.io/HillsboroughHome/**

- Computer: drag to look, arrow keys or W A S D to walk, Shift to go faster, keys 1 to 9 for the rooms, 0 for the front yard. You start on the front lawn; the front door is open.
- Phone: drag to look, the round stick to walk, Rooms to jump.

To run it locally: `python3 -m http.server 8000` in this folder, then open http://localhost:8000. Add `?phone` to see the phone version on a computer.

`assets/full` and `assets/phone` hold the light and colour pictures for each room, `assets/shapes` the 3D shapes. Surface scans are from [Poly Haven](https://polyhaven.com) (CC0). three.js is in `vendor/` (MIT).
