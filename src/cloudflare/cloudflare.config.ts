import {S3Client} from "@aws-sdk/client-s3"
import { R2_ACCESS_KEY_ID, R2_ENDPOINT } from "../config/config"

export const r2 = new S3Client({
    region : "auto",
    endpoint : R2_ENDPOINT,

    credentials : {
        accessKeyId : R2_ACCESS_KEY_ID,
        secretAccessKey : R2_ACCESS_KEY_ID
    }
})