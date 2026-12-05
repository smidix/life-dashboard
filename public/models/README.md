# Character model (optional)

Put a GLB file here named `character.glb` to replace the white mannequin with your own character.
The file is git-ignored, so a personal model never ends up in the repository.

- The app looks for `/models/character.glb`. If it exists it is scaled to a height of about 1.78 units, with the feet on the platform.
- If the file is missing, the mannequin is shown. Nothing else is needed.
- Expected: Y up, feet close to the origin, a static or rigged humanoid. The height is normalised, so any scale works.
