# Deploy ConvoX on Render

ConvoX runs as one Node.js web service. Express serves the built React app and the API, and Socket.IO uses the same origin. MongoDB Atlas stores accounts, messages and uploaded images across deploys and restarts.

## 1. Prepare MongoDB Atlas

1. Create a free **M0** cluster (or reuse one you already have; ConvoX keeps its data in its own `convox` database).
2. Under **Database Access**, add a database user with *Read and write to any database*.
3. Under **Network Access**, allow `0.0.0.0/0`. Render's free plan has no fixed outbound IP addresses.
4. Click **Connect → Drivers** and copy the connection string. Replace `<password>` with the user's password and add the database name before the `?`:

   ```text
   mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/convox?retryWrites=true&w=majority
   ```

## 2. Create the Render service

1. In Render, choose **New → Blueprint** and select the `keenoy009/ConvoX` repository on `main`. Render reads [render.yaml](../render.yaml).
2. Paste the connection string into the `MONGODB_URI` field. `JWT_SECRET` is generated for you.
3. Click **Deploy Blueprint**. When the service is live, open its URL.

The Blueprint uses the free plan in the Singapore region (closest to an Atlas cluster in Mumbai). Change `region` in `render.yaml` before the first deploy if your database lives elsewhere.

### Changing the database later

Open the **convox** service → **Environment**, edit `MONGODB_URI`, and choose **Save, rebuild, and deploy**.

## Runtime settings

| Variable | Purpose |
| --- | --- |
| `MONGODB_URI` | Connection string for the hosted database. Set in the dashboard; never committed. |
| `JWT_SECRET` | Signs login sessions (valid for 7 days). Keep the generated value across deploys to keep people signed in. |
| `NODE_ENV`, `HOST`, `NODE_VERSION` | Set by the Blueprint. |
| `PORT` | Supplied by Render. |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Optional. Set all three to store images on Cloudinary; otherwise images are stored in MongoDB. |

## Verify a deployment

1. Open `/api/status`. It returns `{"status":"ok","database":"connected"}` when the server can reach MongoDB, and HTTP 503 otherwise. Render uses this as its health check.
2. Open the site in two separate browser sessions (one private window), create two accounts, and send a message and an image. The receiving window should update without a refresh, which also confirms the WebSocket connection.

## Free plan notes

- Free web services sleep after 15 minutes without traffic. The next visit wakes the service in about a minute.
- The free Atlas cluster holds 512 MB. Images stored in MongoDB count toward that limit; configure Cloudinary for heavier use.

See also: [Render web services](https://render.com/docs/web-services) · [Blueprint reference](https://render.com/docs/blueprint-spec).
