async function uploadFotoKeCloudinary(dataUrl, publicIdPrefix) {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const uploadPreset = process.env.CLOUDINARY_UPLOAD_PRESET;
  if (!cloudName || !uploadPreset) {
    throw new Error("CLOUDINARY_CLOUD_NAME / CLOUDINARY_UPLOAD_PRESET belum di-set.");
  }
  const form = new URLSearchParams();
  form.append("file", dataUrl);
  form.append("upload_preset", uploadPreset);
  form.append("public_id", publicIdPrefix);

  const resp = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
    method: "POST",
    body: form,
  });
  const json = await resp.json();
  if (!resp.ok || !json.secure_url) {
    throw new Error(json?.error?.message || "Upload ke Cloudinary gagal.");
  }
  return json.secure_url;
}

module.exports = { uploadFotoKeCloudinary };
