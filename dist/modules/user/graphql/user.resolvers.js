"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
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
    welcome(_, args) {
        console.log({ args });
        return "welcome " + args.name;
    }
    mute() {
        return true;
    }
}
exports.default = new UserGQLResolvers();
