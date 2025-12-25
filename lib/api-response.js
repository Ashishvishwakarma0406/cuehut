// lib/api-response.js
import { NextResponse } from 'next/server';
import logger from './logger';

/**
 * Standardized Success Response
 * @param {any} data - Payload
 * @param {number} status - HTTP Status Code (default 200)
 */
export function apiSuccess(data = null, status = 200) {
    return NextResponse.json(
        {
            success: true,
            data,
            error: null,
        },
        { status }
    );
}

/**
 * Standardized Error Response
 * @param {string|object} message - Error message or object
 * @param {string} code - Error code (e.g., 'UNAUTHORIZED')
 * @param {number} status - HTTP Status Code (default 400)
 * @param {Error} error - Original error object for logging
 */
export function apiError(message, code, status = 400, error = null) {
    // 1. Safe Message Extraction
    let safeMessage = "An unexpected error occurred";
    if (typeof message === "string") {
        safeMessage = message;
    } else if (message && typeof message === "object" && message.message) {
        safeMessage = message.message;
    } else if (message) {
        try {
            safeMessage = JSON.stringify(message);
        } catch {
            safeMessage = "Error details unavailable";
        }
    }

    // 2. Logging
    const isInternalError = status >= 500;
    const logMethod = isInternalError ? logger.error.bind(logger) : logger.warn.bind(logger);

    // Construct safe log payload
    const logPayload = {
        code,
        status,
        message: safeMessage,
        err: error ? (error.stack || error.message || error) : undefined
    };

    try {
        logMethod(logPayload, isInternalError ? 'Internal Server Error' : 'Client Error');
    } catch (logErr) {
        // FALLBACK: If structured logging fails, do not crash the request
        console.error("Logger failed:", logErr);
    }

    // 3. Response Construction
    const publicMessage = (process.env.NODE_ENV === 'production' && isInternalError)
        ? 'Internal server error'
        : safeMessage;

    return NextResponse.json(
        {
            success: false,
            data: null,
            error: {
                code: code || (isInternalError ? 'INTERNAL_SERVER_ERROR' : 'BAD_REQUEST'),
                message: publicMessage,
            },
        },
        { status }
    );
}
