# CAMERA_CHOREOGRAPHY.md

- **Act I (Opening → Hero):** Perspective camera (`FOV 38`) dollies smoothly from `z: 3.9 → 2.75` (`power3.out`, `2.0s`) as the portrait assembles, giving immediate spatial arrival.
- **Mouse Orbit Parallax (Hero):** Subtle damped camera/object tilt (`rotY ±0.045`, `rotX ±0.032`) following fine pointer coordinates.
- **Scroll Dolly (Hero → About):** Scrolling forward accelerates particles past the camera plane (`pos.z += scDelay * ...`) as the viewport transitions into `Intro`.
- **Project Stage Parallax:** Each 3D project stage drifts vertically (`yPercent: -3.5 → 3.5`) and rotates from `±4deg` to `0deg` on pointer focus.
- **Directed Film Mode Camera:** Autonomous Lenis scroll choreography (`Watch Film`) glides smoothly through every chapter with a live top progress bar & `ACT I–V` timecode HUD, pausing cleanly on user interaction or button click.
