"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ReactionEnum = exports.PostAvailabilityEnum = void 0;
var PostAvailabilityEnum;
(function (PostAvailabilityEnum) {
    PostAvailabilityEnum[PostAvailabilityEnum["public"] = 0] = "public";
    PostAvailabilityEnum[PostAvailabilityEnum["friends"] = 1] = "friends";
    PostAvailabilityEnum[PostAvailabilityEnum["onlyMe"] = 2] = "onlyMe";
})(PostAvailabilityEnum || (exports.PostAvailabilityEnum = PostAvailabilityEnum = {}));
var ReactionEnum;
(function (ReactionEnum) {
    ReactionEnum[ReactionEnum["like"] = 0] = "like";
    ReactionEnum[ReactionEnum["love"] = 1] = "love";
    ReactionEnum[ReactionEnum["haha"] = 2] = "haha";
    ReactionEnum[ReactionEnum["wow"] = 3] = "wow";
    ReactionEnum[ReactionEnum["sad"] = 4] = "sad";
    ReactionEnum[ReactionEnum["angry"] = 5] = "angry";
})(ReactionEnum || (exports.ReactionEnum = ReactionEnum = {}));
