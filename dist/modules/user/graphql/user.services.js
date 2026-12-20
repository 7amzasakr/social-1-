"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const auth_middlewares_1 = require("../../../middlewares/auth.middlewares");
const validation_middleware_1 = require("../../../middlewares/validation.middleware");
const user_validation_1 = require("../user.validation");
let users = [
    {
        name: "anas",
        age: 20,
        password: "momo"
    }, {
        name: "hamza",
        age: 50
    }
];
class UserGQLResolvers {
    sayHello() {
        return users;
    }
    async welcome(_, args, ctx) {
        const { user } = await (0, auth_middlewares_1.graphQlAuth)(ctx.authorization);
        await (0, validation_middleware_1.graphQlValidation)(user_validation_1.sayHelloSchema, args);
        return `welcome ${user.fullname}`;
    }
    mute() {
        return true;
    }
}
exports.default = new UserGQLResolvers();
