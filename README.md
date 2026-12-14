# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Maintenance mode

Admins can manage visitor availability from **Admin Portal → Server Status**. Global settings are stored in the Firestore document `systemSettings/serverStatus` (`enabled`, `startsAt`, `expectedLiveAt` as milliseconds since epoch or `null`, and `message`). Per-page settings are stored in its `pages` map, keyed by client page. Maintenance can start immediately or be scheduled, and a scheduled end time automatically restores the site or selected page. `/admin/*` routes remain accessible while maintenance mode is active.

Admins can also deactivate student accounts from **Users Control**, optionally setting a reactivation date/time and an explanation. Deactivated users see an access notice and can send a concern; admins review and reactivate accounts from **User Concerns**.

Because clients read the server setting before authentication, `firestore.rules` allows public reads of that document and restricts changes to the configured admin email or an admin custom claim. It also permits authenticated users to submit concerns only for their own UID, and limits concern reads/updates to admins. It preserves the existing authenticated access policy for other documents. Deploy rules with `firebase deploy --only firestore:rules --project <your-firebase-project-id>` after signing in to the Firebase CLI.

## Expanding the Oxlint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and Oxlint's TypeScript related rules in your project.
