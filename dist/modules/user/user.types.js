"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.FriendRequestEnum = exports.RoleEnum = exports.ProviderEnum = exports.GenderEnum = void 0;
var GenderEnum;
(function (GenderEnum) {
    GenderEnum[GenderEnum["male"] = 0] = "male";
    GenderEnum[GenderEnum["female"] = 1] = "female";
})(GenderEnum || (exports.GenderEnum = GenderEnum = {}));
var ProviderEnum;
(function (ProviderEnum) {
    ProviderEnum[ProviderEnum["system"] = 0] = "system";
    ProviderEnum[ProviderEnum["google"] = 1] = "google";
    ProviderEnum[ProviderEnum["facebook"] = 2] = "facebook";
})(ProviderEnum || (exports.ProviderEnum = ProviderEnum = {}));
var RoleEnum;
(function (RoleEnum) {
    RoleEnum[RoleEnum["user"] = 0] = "user";
    RoleEnum[RoleEnum["admin"] = 1] = "admin";
})(RoleEnum || (exports.RoleEnum = RoleEnum = {}));
var FriendRequestEnum;
(function (FriendRequestEnum) {
    FriendRequestEnum[FriendRequestEnum["pending"] = 0] = "pending";
    FriendRequestEnum[FriendRequestEnum["accepted"] = 1] = "accepted";
    FriendRequestEnum[FriendRequestEnum["rejected"] = 2] = "rejected";
})(FriendRequestEnum || (exports.FriendRequestEnum = FriendRequestEnum = {}));
