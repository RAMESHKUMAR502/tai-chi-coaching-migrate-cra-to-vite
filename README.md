# Tai Chi AI Coach

A React and TypeScript app built with Vite. It uses MediaPipe Pose to track
movement and provides coaching feedback while practicing the Yang 24 form.
Optional voice guidance speaks new feedback using the browser's built-in speech
synthesis when supported. Speech uses a slower rate and maximum browser speech
volume; adjust your device or browser volume if it is too quiet. Available voices
and their sound quality depend on your browser and operating system.

## Voice Guidance

Start a practice session, then use the on-screen controls to enable or disable
Voice Guidance, mute or unmute it, or stop the current announcement. Guidance is
off by default. When enabled, new coaching feedback is spoken automatically.

Voice Guidance uses the browser's built-in Web Speech API; no additional
dependencies are required. It skips unchanged or previously spoken feedback,
does not queue speech while an announcement is active, and applies a 5-second
cooldown between announcements. Speech stops when guidance is disabled or muted,
the session ends, or the app component is removed.

The current speech settings are a rate of 0.7, volume 1.0, and language `en-US`.
If speech synthesis is unavailable, the controls are disabled and the app shows a
support message. Playback errors are reported in the app. Speech availability
and voice quality depend on the browser and operating system.

## Getting Started

Install the dependencies from the project directory:

```sh
npm install
```

## Available Scripts

In the project directory, you can run:

### `npm start`

Runs the app in development mode. Open [http://localhost:5173](http://localhost:5173)
to view it in your browser. Vite updates the page as you make changes.

### `npm test`

Runs the test suite once with Vitest.

### `npm run build`

Type-checks the app and builds an optimized production bundle in the `dist`
folder. The generated assets are minified and ready to deploy.

### `npm run preview`

Serves the production build locally so you can check it before deployment. Run
`npm run build` first.

## Learn More

- [Vite Guide](https://vite.dev/guide/)
- [React Documentation](https://react.dev/learn)
- [TypeScript Handbook](https://www.typescriptlang.org/docs/)
- [Vitest Guide](https://vitest.dev/guide/)
- [Testing Library Documentation](https://testing-library.com/docs/react-testing-library/intro/)
