"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BaseRepo = void 0;
class BaseRepo {
    model;
    constructor(model) {
        this.model = model;
    }
    async find(filter, options) {
        const res = await this.model.find(filter, "", options);
        return res;
    }
    async findOne(filter, options) {
        return await this.model.findOne(filter, null, options);
    }
    async create(data) {
        return await this.model.create(data);
    }
    async findOneAndUpdate(filter, update, options = { returnDocument: "after" }) {
        return await this.model.findOneAndUpdate(filter, update, options);
    }
    async updateMany(filter, update) {
        return await this.model.updateMany(filter, update);
    }
    async countDocuments(filter) {
        return await this.model.countDocuments(filter);
    }
}
exports.BaseRepo = BaseRepo;
