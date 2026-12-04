# Lily geometry source

Petal curvature adapted from https://github.com/Kenzamn/lily/blob/main/lily.html
at commit `5a4a49746cc34c1fdba12fe66f58e7617f6e7b2c`, retrieved 4 December 2026.
The upstream repository had no license file.

The local adaptation samples one bloom, a bud, branching stems and leaves onto
a voxel grid. The material palette is limited to warm ivory, muted blush and moss
green. Plants use smaller varied sizes and asymmetric placement in the snow.
`SnowLilies.jsx` merges those blocks into shared geometry, shades them with the
same Lambert lighting as the world's other voxel props, and applies matching
rooted wind deformation in the visible and shadow passes.

The original point grains, hairs, connector lines, standalone page and modal
are not used. The earlier smooth physical-material bouquet was replaced because
it did not fit the block-built world.
