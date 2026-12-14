import { DeleteObjectsCommand, GetObjectCommand, PutObjectCommand } from "@aws-sdk/client-s3"
import { getSignedUrl } from "@aws-sdk/s3-request-presigner"
import { randomUUID } from "node:crypto"
import { R2_BUCKET_NAME, R2_PUBLIC_URL } from "../config/config"
import { r2 } from "./cloudflare.config"

// any object that has these three fields (Express.Multer.File or a custom one)
export interface UploadedFile {
    buffer: Buffer
    mimetype: string
    originalname: string
}

const safeFileName = (name: string) => name.replace(/[^\w.-]+/g, "_") || "file"

class R2Service {
    private key(path: string, file: UploadedFile) {
        const folder = path.replace(/^\/+|\/+$/g, "")
        return `${folder}/${randomUUID()}-${safeFileName(file.originalname)}`
    }

    async uploadFile({ path = "public", file }: { path?: string; file: UploadedFile }) {
        const Key = this.key(path, file)

        await r2.send(new PutObjectCommand({
            Bucket: R2_BUCKET_NAME,
            Key,
            Body: file.buffer,
            ContentType: file.mimetype
        }))

        return Key
    }

    async uploadFiles({ path = "public", files }: { path?: string; files: UploadedFile[] }) {
        const keys: string[] = []

        for (const file of files) {
            keys.push(await this.uploadFile({ path, file }))
        }

        return keys
    }

    async deleteFiles({ keys }: { keys: string[] }) {
        if (!keys.length) return

        await r2.send(new DeleteObjectsCommand({
            Bucket: R2_BUCKET_NAME,
            Delete: {
                Objects: keys.map((Key) => ({ Key })),
                Quiet: true
            }
        }))
    }

    // works when the bucket is public (r2.dev or a custom domain)
    url(key: string) {
        return `${R2_PUBLIC_URL.replace(/\/$/, "")}/${key}`
    }

    // use this instead of url() when the bucket is private
    async presignedGet({ key, expiresIn = 3600 }: { key: string; expiresIn?: number }) {
        return await getSignedUrl(
            r2,
            new GetObjectCommand({ Bucket: R2_BUCKET_NAME, Key: key }),
            { expiresIn }
        )
    }
}

export const r2Service = new R2Service()
