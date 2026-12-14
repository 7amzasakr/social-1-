"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.r2 = void 0;
const client_s3_1 = require("@aws-sdk/client-s3");
const config_1 = require("../config/config");
exports.r2 = new client_s3_1.S3Client({
    region: "auto",
    endpoint: config_1.R2_ENDPOINT,
    credentials: {
        accessKeyId: config_1.R2_ACCESS_KEY_ID,
        secretAccessKey: config_1.R2_SECRET_ACCESS_KEY
    }
});
