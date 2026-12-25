# INKED

INKED is a static face-tattoo try-on studio. It runs directly in the browser without a framework, package install, analytics, or image-processing service.

## Try it locally

Serve this directory from `localhost` or another HTTPS origin, then open the page in a browser. Camera access requires a secure context and the visitor's permission. If camera access is unavailable, choose **Upload a photo**; the image is previewed locally and is not sent to a server.

The studio offers five face-placement presets, four opaque tattoo designs with soft color-matched halos, a six-color palette plus a custom picker, single-color and up-to-three-color blends, scale and ink-softness controls, draggable placement refinement, camera mirroring, and a downloadable preview. On-device MediaPipe face landmarks keep the design attached as the face moves and turns. Placement presets are starting points; drag the design to fine-tune it.

The face-tracking JavaScript, WebAssembly runtime, and model are downloaded from public CDNs when a preview starts. They run in the browser; camera frames and photos are never uploaded. If the tracker cannot load, the manual placement and drag controls remain available.

## Temporary Vercel deployment

The repository is configured as a static Vercel site. Link it to a Vercel project and deploy the repository root:

```sh
vercel
```

For a preview deployment, use:

```sh
vercel --yes
```

Deploying requires an authenticated Vercel CLI session and a linked or authorized Vercel project. Camera access works on the resulting HTTPS deployment. Camera frames and uploaded photos are not transmitted to the app.
