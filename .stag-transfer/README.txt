VILLAIN RUN: THE IRON STAG
Game unit: winterfallStag

idle-original.png is the byte-identical user-approved source.
idle.webp is that image proportionally resampled and padded only, for gameplay.

Atlases are 1536x1536; row-major 4x4 grid of 384x384 RGBA tiles, with feet aligned to the y=371 baseline.
Rows correspond to four original drawn poses. Columns 2-4 repeat each drawn pose as a hold; no optical interpolation or distortion.
Use frame indices [0,4,8,12] for crisp keyframes, or all 16 for evenly timed holds.
Atlas PNG source art and each original 384x384 pose are included. Idle is not used as any action pose or as a motion transform.

charge: Antler Charge
sweep: Winterfall Sweep
lock: Lock the Plates and Iron Refit
slam: Avalanche Slam; use frame 0 to telegraph Avalanche Windup.
