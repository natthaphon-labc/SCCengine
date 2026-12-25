# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and Oxlint's TypeScript related rules in your project.

## Training attendance tracking

Run the API and frontend in separate terminals:

```sh
npm run server
npm run dev
```

The API listens on port `3001` by default and stores sessions in `training.db`. Set `PORT` or `TRAINING_DB_PATH` to override these defaults; set `VITE_TRAINING_API_URL` when the API runs at a different URL. Sessions pause when heartbeats are missed and can be resumed within 10 minutes.

This tracker confirms activity in the SCC app, not presence inside an external Meet or Zoom call. It also trusts the user ID sent by the frontend, so it is not suitable for production attendance verification until server-side authentication and meeting-provider attendance checks are implemented.

## Meeting posts

Create online meetings from the department post composer using the Meeting option. Meeting posts include a platform, link, date, and time range, and keep the existing attendance-tracking actions. Existing meetings are also shown in the post feed.

## E-learning videos

Lesson attachments support uploaded video files (such as MP4, WebM, and MOV). Videos unlock in lesson and attachment order after the previous video is watched to the end; YouTube links require the learner to confirm that they finished watching. Reading documents and watching videos do not add to tracked training hours. Uploaded lesson files use the browser's IndexedDB storage, like other e-learning attachments.
