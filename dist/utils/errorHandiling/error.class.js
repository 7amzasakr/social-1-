"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.UnAuthorizedException = exports.NotFoundException = exports.TooManyRequestsException = exports.ConflictException = exports.ForbiddenException = exports.BadRequestException = exports.AppError = void 0;
class AppError extends Error {
    statusCode = 500;
    details;
    constructor(msg, statusCode, details) {
        super(msg);
        this.statusCode = statusCode;
        this.details = details;
    }
}
exports.AppError = AppError;
class BadRequestException extends AppError {
    constructor(msg = "Bad request", details) {
        super(msg, 400, details);
    }
}
exports.BadRequestException = BadRequestException;
class ForbiddenException extends AppError {
    constructor(msg = "Forbidden") {
        super(msg, 403);
    }
}
exports.ForbiddenException = ForbiddenException;
class ConflictException extends AppError {
    constructor(msg = "Conflict") {
        super(msg, 409);
    }
}
exports.ConflictException = ConflictException;
class TooManyRequestsException extends AppError {
    constructor(msg = "Too many requests") {
        super(msg, 429);
    }
}
exports.TooManyRequestsException = TooManyRequestsException;
class NotFoundException extends AppError {
    constructor(msg = "not found") {
        super(msg, 404);
    }
}
exports.NotFoundException = NotFoundException;
class UnAuthorizedException extends AppError {
    constructor(msg = "UnAuthorized") {
        super(msg, 401);
    }
}
exports.UnAuthorizedException = UnAuthorizedException;
