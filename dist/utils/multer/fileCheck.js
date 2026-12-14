"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.fileCheck = void 0;
const file_type_1 = require("file-type");
const promises_1 = __importDefault(require("fs/promises"));
const uploadFile_1 = require("./uploadFile");
const error_class_1 = require("../errorHandiling/error.class");
// no storageType argument anymore:
// - memoryStorage  -> file.buffer
// - diskStorage    -> file.path
// so it works with uploadImage, uploadFile(HARD) and uploadFile(MEMORY) the same way
const fileCheck = ({ allowedMimeTypes = uploadFile_1.imageMimeTypes, required = false } = {}) => {
    return async (req, res, next) => {
        const file = req.file;
        if (!file) {
            if (required) {
                throw new error_class_1.BadRequestException("file is required");
            }
            return next();
        }
        const data = file.buffer
            ? await (0, file_type_1.fileTypeFromBuffer)(file.buffer)
            : file.path
                ? await (0, file_type_1.fileTypeFromFile)(file.path)
                : undefined;
        if (!data || !allowedMimeTypes.includes(data.mime)) {
            // diskStorage already wrote the file, remove it so rejected files don't stay on the server
            if (file.path) {
                await promises_1.default.unlink(file.path).catch(() => { });
            }
            throw new error_class_1.BadRequestException("file type not included");
        }
        // trust the detected type, not the mimetype sent by the client
        file.mimetype = data.mime;
        next();
    };
};
exports.fileCheck = fileCheck;
