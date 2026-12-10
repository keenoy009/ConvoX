# Deploy ConvoX on Render

ConvoX runs as one Node.js web service. Express serves the built React app and the API, and Socket.IO uses the same origin. MongoDB stores accounts, messages, and uploaded images across deploys.

## Create the service

1. Prepare a MongoDB database and a database user with read/write access to the ConvoX database. Use the database name in the connection string. If you use Atlas IP restrictions, allow the outbound IP ranges listed for your Render service.
2. In Render, choose **New → Blueprint** and select the `keenoy009/ConvoX` repository and its `main` branch. Render reads the service definition from [render.yaml](../render.yaml).
3. Enter your MongoDB connection string in Render’s private `MONGODB_URI` field. The Blueprint generates a separate `JWT_SECRET` for the hosted app.
4. Deploy the Blueprint. When Render marks it live, open the service URL. To check the API, open `/api/status` on the same domain.

## Runtime settings

| Variable | Purpose |
| --- | --- |
| `MONGODB_URI` | Connection string for the hosted database. |
| `JWT_SECRET` | Signs login sessions. Keep the generated value across deploys to preserve sessions. |
| `PORT` | Render supplies the listening port. |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Optional. Set all three to store uploaded images in Cloudinary. With all three empty, uploads are stored in MongoDB. |

The Blueprint uses a single free web service. Local development uses its own MongoDB process, so local accounts and conversations stay on your machine.

## Verify a deployment

Open the service URL in two separate browser sessions. Create two accounts, send a message and an image, and refresh the receiving session to check history. A sign-in screen confirms the frontend loads. A successful two-account exchange also checks the database, authenticated API, and socket connection.

For provider-specific settings, see [Render web services](https://render.com/docs/web-services) and the [Blueprint configuration reference](https://render.com/docs/blueprint-spec).
