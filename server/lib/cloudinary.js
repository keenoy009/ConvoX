import { v2 as cloudinary } from "cloudinary";

cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
});

export async function storeImage(image) {
    if (typeof image !== "string" || image.length > 2800000 || !/^data:image\/(?:png|jpeg|gif|webp);base64,[a-zA-Z0-9+/]+=*$/i.test(image)) {
        throw Object.assign(new Error("Choose a JPG, PNG, GIF or WebP image up to 2 MB."), { status: 400 });
    }
    const { cloud_name, api_key, api_secret } = cloudinary.config();
    if (process.env.CONVOX_LOCAL === "1" || ![cloud_name, api_key, api_secret].some(Boolean)) return image;
    if (![cloud_name, api_key, api_secret].every(Boolean)) {
        throw new Error("Incomplete Cloudinary configuration.");
    }
    const upload = await cloudinary.uploader.upload(image, { resource_type: "image" });
    return upload.secure_url;
}
