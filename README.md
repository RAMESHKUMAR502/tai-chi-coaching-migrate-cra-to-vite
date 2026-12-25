# Tai Chi AI Coach

A React and TypeScript app built with Vite. It uses MediaPipe Pose to track
movement and provides coaching feedback while practicing the Yang 24 form.
Optional voice guidance speaks new feedback using the browser's built-in speech
synthesis when supported. Speech uses a slower rate and maximum browser speech
volume; adjust your device or browser volume if it is too quiet. Available voices
and their sound quality depend on your browser and operating system.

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
