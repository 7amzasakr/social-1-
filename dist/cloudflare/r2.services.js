"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.r2Service = void 0;
const client_s3_1 = require("@aws-sdk/client-s3");
const s3_request_presigner_1 = require("@aws-sdk/s3-request-presigner");
const node_crypto_1 = require("node:crypto");
const config_1 = require("../config/config");
const cloudflare_config_1 = require("./cloudflare.config");
const safeFileName = (name) => name.replace(/[^\w.-]+/g, "_") || "file";
class R2Service {
    key(path, file) {
        const folder = path.replace(/^\/+|\/+$/g, "");
        return `${folder}/${(0, node_crypto_1.randomUUID)()}-${safeFileName(file.originalname)}`;
    }
    async uploadFile({ path = "public", file }) {
        const Key = this.key(path, file);
        await cloudflare_config_1.r2.send(new client_s3_1.PutObjectCommand({
            Bucket: config_1.R2_BUCKET_NAME,
            Key,
            Body: file.buffer,
            ContentType: file.mimetype
        }));
        return Key;
    }
    async uploadFiles({ path = "public", files }) {
        const keys = [];
        for (const file of files) {
            keys.push(await this.uploadFile({ path, file }));
        }
        return keys;
    }
    async deleteFiles({ keys }) {
        if (!keys.length)
            return;
        await cloudflare_config_1.r2.send(new client_s3_1.DeleteObjectsCommand({
            Bucket: config_1.R2_BUCKET_NAME,
            Delete: {
                Objects: keys.map((Key) => ({ Key })),
                Quiet: true
            }
        }));
    }
    // works when the bucket is public (r2.dev or a custom domain)
    url(key) {
        return `${config_1.R2_PUBLIC_URL.replace(/\/$/, "")}/${key}`;
    }
    // use this instead of url() when the bucket is private
    async presignedGet({ key, expiresIn = 3600 }) {
        return await (0, s3_request_presigner_1.getSignedUrl)(cloudflare_config_1.r2, new client_s3_1.GetObjectCommand({ Bucket: config_1.R2_BUCKET_NAME, Key: key }), { expiresIn });
    }
}
exports.r2Service = new R2Service();
