"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.userModel = void 0;
const mongoose_1 = require("mongoose");
const user_types_1 = require("../../modules/user/user.types");
const encryption_1 = require("../../utils/security/encryption");
const hach_1 = require("../../utils/security/hach");
const userSchema = new mongoose_1.Schema({
    firstName: {
        type: String,
        required: true,
        min: 2,
        max: 50
    },
    lastName: {
        type: String,
        required: true,
        min: 2,
        max: 50
    },
    email: {
        type: String,
        required: true,
        unique: true
    },
    password: {
        type: String,
        required: function () {
            return this.provider == user_types_1.ProviderEnum.system ? true : false;
        }
    },
    phone: {
        type: String,
        set(value) {
            //return "0"
            return (0, encryption_1.encryption)(value);
        },
        get(value) {
            if (!value)
                return value;
            try {
                return (0, encryption_1.decryption)(value);
            }
            catch {
                // value may already be decrypted when a populated user is serialized
                return value;
            }
        }
    },
    age: Number,
    profileImage: {
        key: { type: String },
        url: { type: String }
    },
    gender: {
        type: Number,
        enum: user_types_1.GenderEnum
    },
    provider: {
        type: Number,
        enum: user_types_1.ProviderEnum,
        default: user_types_1.ProviderEnum.system
    },
    role: {
        type: Number,
        enum: user_types_1.RoleEnum,
        default: user_types_1.RoleEnum.user
    },
    bio: String,
    userName: {
        type: String,
        required: function () {
            return this.provider == user_types_1.ProviderEnum.system ? true : false;
        },
        //uniqe : true
    },
    confirmedAt: {
        type: Date
    },
    blockedAt: Date,
    deletedAt: {
        type: Date
    }
}, {
    timestamps: true,
    strict: true,
    strictQuery: true,
    optimisticConcurrency: true,
    toJSON: {
        virtuals: true,
        getters: true,
        transform(doc, ret) {
            delete ret.id;
            delete ret.password;
            return ret;
        }
    },
    toObject: {
        virtuals: true,
        getters: true,
        transform(doc, ret) {
            delete ret.id;
            return ret;
        }
    },
    virtuals: {
        fullname: {
            get() {
                return this.firstName + " " + this.lastName;
            },
            set(value) {
                const [firstName, lastName] = value.split(" ");
                if (!firstName || !lastName) {
                    throw new Error("in-valid fullname");
                }
                this.set("firstName", firstName);
                this.set("lastName", lastName);
            }
        }
    }
});
userSchema.pre(["save", "updateOne", "deleteOne"], { document: true, query: false }, async function () {
    // console.log(this.password);
    // console.log(this.isNew);
    // console.log(this.isDirectModified);
    if (this.isNew || this.isModified("password")) {
        if (this.password) {
            this.password = await (0, hach_1.createHash)(this.password);
        }
    }
});
userSchema.pre(["findOne", "find", "findOneAndUpdate", "findOneAndDelete"], function () {
    // console.log();
    const query = this.getQuery();
    // console.log({
    //     ...query,deletedAt : {
    //         $exists : false
    //     }
    // });
    this.setQuery({
        ...query,
        deletedAt: {
            $exists: false
        }
    });
});
// userSchema.post("findOne",function(){
//     this.setQuery({
//         deletedAt : {
//             $exists : true
//         }
//     })    
// })
exports.userModel = (0, mongoose_1.model)("User", userSchema);
