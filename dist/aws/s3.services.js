"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.s3Config = void 0;
const client_s3_1 = require("@aws-sdk/client-s3");
const config_1 = require("../config/config");
const nanoid_1 = require("nanoid");
const error_class_1 = require("../utils/errorHandiling/error.class");
const lib_storage_1 = require("@aws-sdk/lib-storage");
const fs_1 = require("fs");
const path_1 = require("path");
const s3_request_presigner_1 = require("@aws-sdk/s3-request-presigner");
class S3Config {
    S3Client;
    constructor() {
        this.S3Client = new client_s3_1.S3Client({
            region: config_1.REGION,
            credentials: {
                accessKeyId: config_1.ACCESS_KEY_ID,
                secretAccessKey: config_1.SECRET_ACCESS_KEY
            }
        });
    }
    Key(path, name) {
        return `${config_1.APPLICATION_NAME}/${(0, nanoid_1.nanoid)(10)}-${path}`;
    }
    async uploadFile({ Bucket = config_1.BUCKET_NAME, path = "public", file, ACL = client_s3_1.ObjectCannedACL.private }) {
        const command = new client_s3_1.PutObjectCommand({
            Bucket,
            Key: this.Key(path),
            ACL,
            Body: file.buffer,
            ContentType: file.mimetype
        });
        await this.S3Client.send(command);
        if (!command.input.Key) {
            throw new error_class_1.BadRequestException("file interrupted");
        }
        return command.input.Key;
    }
    async uploadFiles({ Bucket = config_1.BUCKET_NAME, path = "public", files, ACL = client_s3_1.ObjectCannedACL.private }) {
        const keys = [];
        for (const file of files) {
            const key = await this.uploadFile({
                Bucket,
                path,
                ACL,
                file
            });
            keys.push(key);
        }
        return keys;
    }
    async getFile({ Bucket = config_1.BUCKET_NAME, Key, }) {
        const command = new client_s3_1.GetObjectCommand({
            Bucket,
            Key,
        });
        return await this.S3Client.send(command);
    }
    async uploadLargeFile({ Bucket = config_1.BUCKET_NAME, path = "public", file, ACL = client_s3_1.ObjectCannedACL.private, partSize = 5 }) {
        const upload = new lib_storage_1.Upload({
            client: this.S3Client,
            params: {
                Bucket,
                Key: this.Key(path, file.originalname),
                Body: (0, fs_1.createReadStream)(file.path),
                ContentType: file.mimetype,
                ACL,
            },
            partSize: partSize * 1024 * 1024,
        });
        upload.on("httpUploadProgress", (progress) => {
            console.log("large file upload progress is => ", progress);
        });
        const result = await upload.done();
        if (!result.Key) {
            throw new error_class_1.BadRequestException("file inerrupted");
        }
        const rmPath = (0, path_1.resolve)(file.path);
        (0, fs_1.rm)(rmPath, () => { });
        return result.Key;
    }
    async createPresignedURL({ Bucket = config_1.BUCKET_NAME, path = "public", filename, ContentType, expiresIn = 30 }) {
        const key = this.Key(path, filename);
        const command = new client_s3_1.PutObjectCommand({
            Bucket: config_1.BUCKET_NAME,
            Key: key,
            ContentType
        });
        const url = await (0, s3_request_presigner_1.getSignedUrl)(this.S3Client, command, {
            expiresIn
        });
        return {
            url,
            key: command.input.Key
        };
    }
}
// export default new S3Config
exports.s3Config = new S3Config();
