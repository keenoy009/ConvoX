# ConvoX

ConvoX is a one-to-one chat app built with React, Express, Socket.IO, and MongoDB. Send a message, share a photo, and see when a contact comes online. Conversations and unread counts follow your account across sessions.

![ConvoX showing a conversation, the contact list, and shared media](docs/chat-preview.jpg)

## Run locally

Install Node.js 24 and npm, then run these commands from the repository root.

```sh
npm run setup
npm start
```

Open [localhost:5000](http://localhost:5000). To try a conversation, create a second account in a private browser window and select it from the contact list.

The first launch downloads a MongoDB binary. Later launches reuse it. Your local accounts, messages, images, and session key persist in `server/.local/`.

## How chat works

- **Messaging.** Express saves each message to MongoDB. Socket.IO then tells both participants’ open sessions to refresh the conversation.
- **Presence and unread counts.** Each signed-in account joins its own socket room. Opening a conversation marks incoming messages as seen.
- **Photos and profiles.** Share images up to 2 MB, browse a conversation’s shared media, and update your display name, photo, and bio.
- **Conversation controls.** Delete one of your own messages or clear a conversation for both participants. On mobile, open **Details** for shared media and chat controls.

## Repository layout

```text
client/
  public/            Static files served from the site root
  src/
    assets/          Images and icons
    components/      Contact list, conversation, and profile sidebar
    context/         Session state and live chat subscriptions
    lib/             Image input and message formatting
    pages/           Login, home, and profile screens
server/
  controllers/       Account and message operations
  lib/               Database, media, and session helpers
  middleware/        Authentication for protected routes
  models/            MongoDB user and message schemas
  routes/            HTTP endpoints
  local.js           Local MongoDB launcher
  server.js          Express and Socket.IO entry point
docs/                App preview and hosting instructions
render.yaml          Render service definition
```

## Development

| Task | Command from the repository root |
| --- | --- |
| Start the local API and database | `npm --prefix server run local` |
| Start the frontend with hot reload in a second terminal | `npm --prefix client run dev` |
| Lint the frontend | `npm --prefix client run lint` |
| Build the frontend for the Express server | `npm run build` |
| Build and run with your configured MongoDB database | `npm run start:configured` |

For a configured database, copy `server/.env.example` to `server/.env` and fill in the connection string and a private signing key. For hosting, see the [Render deployment guide](docs/deployment.md).

## Author

Keenoy Monteiro · [GitHub](https://github.com/keenoy009) · [LinkedIn](https://www.linkedin.com/in/keenoy-monteiro-08803b276/)
