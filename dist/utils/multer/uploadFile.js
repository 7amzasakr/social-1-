"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.uploadImage = exports.upload = exports.uploadFile = exports.StorageTypeEnum = void 0;
const multer_1 = __importStar(require("multer"));
const promises_1 = __importDefault(require("fs/promises"));
var StorageTypeEnum;
(function (StorageTypeEnum) {
    StorageTypeEnum[StorageTypeEnum["HARD"] = 0] = "HARD";
    StorageTypeEnum[StorageTypeEnum["MEMORY"] = 1] = "MEMORY";
})(StorageTypeEnum || (exports.StorageTypeEnum = StorageTypeEnum = {}));
const uploadFile = ({ dest = "/general", storageType = StorageTypeEnum.HARD }) => {
    let storage;
    if (storageType == StorageTypeEnum.HARD) {
        storage = (0, multer_1.diskStorage)({
            //destination : "./uploads/"+dest,
            destination: async (req, file, cb) => {
                const userId = req.user?._id || "";
                const folderName = `./uploads/${dest}/${userId}`;
                try {
                    await promises_1.default.access(folderName);
                }
                catch (error) {
                    await promises_1.default.mkdir(folderName, {
                        recursive: true
                    });
                }
                cb(null, folderName);
            },
            filename: (req, file, cb) => {
                const username = req.user?.userName || "";
                const filename = username + "_" + Date.now() + "_" + file.originalname;
                cb(null, filename);
            }
        });
    }
    else {
        storage = (0, multer_1.memoryStorage)();
    }
    return (0, multer_1.default)({
        storage
    });
};
exports.uploadFile = uploadFile;
exports.upload = (0, multer_1.default)({
    storage: multer_1.default.memoryStorage(),
    limits: {
        fileSize: 5 * 1024 * 1024
    }
});
exports.uploadImage = (0, multer_1.default)({
    storage: multer_1.default.memoryStorage(),
    limits: {
        fileSize: 5 * 1024 * 1024
    },
    fileFilter: (req, file, cb) => {
        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp"
        ];
        if (!allowedTypes.includes(file.mimetype)) {
            return cb(new Error("only images are allowed"));
        }
        cb(null, true);
    }
});
