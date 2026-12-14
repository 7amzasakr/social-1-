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
const express_1 = __importDefault(require("express"));
const user_controller_1 = __importStar(require("./modules/user/user.controller"));
const post_controller_1 = __importStar(require("./modules/post/post.controller"));
const config_1 = require("./config/config");
const mongo_connection_1 = require("./DB/mongo.connection");
const user_model_1 = require("./DB/models/user.model");
// // import s3Services from "./aws/s3.services"
// import { promisify } from "node:util"
// import { pipeline } from "node:stream"
const morgan_1 = __importDefault(require("morgan"));
const graphql_1 = require("graphql");
const express_2 = require("graphql-http/lib/use/express");
// const createWritePipe = promisify(pipeline)
const app = (0, express_1.default)();
app.use(express_1.default.json());
(0, mongo_connection_1.DBConnection)();
app.use((0, morgan_1.default)("dev"));
app.get("/", (req, res, next) => {
    res.status(200).json({
        msg: "social media app"
    });
});
app.get("/hooks", async (req, res) => {
    const user = new user_model_1.userModel({
        fullname: "hamza aa",
        email: "a@gmail.com",
        password: "asfv",
        userName: "jkmng",
        phone: "0441"
    });
    await user.save();
    res.json({ msg: "Done q" });
    // const data = await user.save()
    // res.json({data})
});
app.use(user_controller_1.routes.base, user_controller_1.default);
app.use(post_controller_1.routes.base, post_controller_1.default);
// app.use("/uploads",express.static("./uploads"))
const schema = new graphql_1.GraphQLSchema({
    query: new graphql_1.GraphQLObjectType({
        name: "Query",
        fields: {
            hello: {
                type: graphql_1.GraphQLString,
                resolve: () => {
                    return "hello";
                }
            },
            name: {
                type: graphql_1.GraphQLInt,
                resolve: () => {
                    return 10;
                }
            }
        }
    }),
    mutation: new graphql_1.GraphQLObjectType({
        name: "Mutation",
        fields: {
            login: {
                type: graphql_1.GraphQLString,
                resolve: () => {
                    return "hello from mutation";
                }
            }
        }
    })
});
app.all("/graphQl", (0, express_2.createHandler)({
    schema
}));
//_____________________________________AWS___________________________________
// app.get("/uploads/*keys",async(req,res)=>{
//     const path = req.params.keys.join("/")
//     const {Body} = await s3Services.getFile({Key:path})
//     return createWritePipe(Body as NodeJS.ReadableStream,res)
// })
app.use((err, req, res, next) => {
    res.status(err.statusCode || 500).json({
        msg: err.message,
        statusCode: err.statusCode
    });
});
app.listen(config_1.PORT, () => {
    console.log("server is running on port ", config_1.PORT);
});
