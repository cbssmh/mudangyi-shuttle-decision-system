const { z } = require('zod');

const MAX_PASSENGERS = 45;

function parseNumberInput(value, { integer = false } = {}) {
    if (typeof value === 'number') {
        if (!Number.isFinite(value)) return null;
        if (integer && !Number.isInteger(value)) return null;
        return value;
    }

    if (typeof value !== 'string') return null;

    const trimmed = value.trim();
    if (trimmed.length === 0) return null;

    const numericPattern = integer
        ? /^[+-]?\d+$/
        : /^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/;

    if (!numericPattern.test(trimmed)) return null;

    const parsed = Number(trimmed);
    if (!Number.isFinite(parsed)) return null;
    if (integer && !Number.isInteger(parsed)) return null;

    return parsed;
}

function numericField({ name, label, min, max, integer = false }) {
    return z.any().transform((value, ctx) => {
        const parsed = parseNumberInput(value, { integer });

        if (parsed === null) {
            ctx.addIssue({
                code: 'custom',
                message: `${label} must be a valid ${integer ? 'integer' : 'number'}.`
            });
            return z.NEVER;
        }

        if (min !== undefined && parsed < min) {
            ctx.addIssue({
                code: 'custom',
                message: `${label} must be between ${min} and ${max}.`
            });
            return z.NEVER;
        }

        if (max !== undefined && parsed > max) {
            ctx.addIssue({
                code: 'custom',
                message: `${label} must be between ${min} and ${max}.`
            });
            return z.NEVER;
        }

        return parsed;
    });
}

function optionalNumericField(options) {
    return z.any().optional().transform((value, ctx) => {
        if (value === undefined) return undefined;

        const result = numericField(options).safeParse(value);
        if (!result.success) {
            result.error.issues.forEach((issue) => ctx.addIssue(issue));
            return z.NEVER;
        }

        return result.data;
    });
}

const busIdSchema = z.any().transform((value, ctx) => {
    if (typeof value !== 'string') {
        ctx.addIssue({ code: 'custom', message: 'Bus ID is required.' });
        return z.NEVER;
    }

    const trimmed = value.trim();
    if (trimmed.length === 0) {
        ctx.addIssue({ code: 'custom', message: 'Bus ID is required.' });
        return z.NEVER;
    }

    if (!/^[A-Za-z][A-Za-z0-9_-]*$/.test(trimmed)) {
        ctx.addIssue({
            code: 'custom',
            message: 'Bus ID must start with a letter and contain only letters, numbers, hyphens, or underscores.'
        });
        return z.NEVER;
    }

    return trimmed;
});

const positiveIdSchema = numericField({
    name: 'id',
    label: 'Station ID',
    min: 1,
    max: Number.MAX_SAFE_INTEGER,
    integer: true
});

const booleanSchema = z.boolean({
    error: 'Value must be a boolean.'
});

const requiredTextSchema = (label) => z.string()
    .transform((value) => value.trim())
    .pipe(z.string().min(1, `${label} is required.`));

const dateQuerySchema = z.object({
    date: z.string()
        .trim()
        .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must use YYYY-MM-DD format.')
        .refine((value) => {
            const parsed = new Date(`${value}T00:00:00.000Z`);
            return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
        }, 'Date must be a valid calendar date.')
        .optional()
});

const busLocationSchema = z.object({
    busId: busIdSchema,
    latitude: numericField({
        name: 'latitude',
        label: 'Latitude',
        min: -90,
        max: 90
    }),
    longitude: numericField({
        name: 'longitude',
        label: 'Longitude',
        min: -180,
        max: 180
    }),
    current_passengers: numericField({
        name: 'current_passengers',
        label: 'Passenger count',
        min: 0,
        max: MAX_PASSENGERS,
        integer: true
    }),
    is_lunch_mode: booleanSchema
});

const stationCountSchema = z.object({
    busId: busIdSchema,
    countChange: numericField({
        name: 'countChange',
        label: 'Passenger count change',
        min: -MAX_PASSENGERS,
        max: MAX_PASSENGERS,
        integer: true
    }),
    is_lunch_mode: booleanSchema
});

const stationIdParamsSchema = z.object({
    id: positiveIdSchema
});

const weatherQuerySchema = z.object({
    lat: optionalNumericField({
        name: 'lat',
        label: 'Latitude',
        min: -90,
        max: 90
    }),
    lon: optionalNumericField({
        name: 'lon',
        label: 'Longitude',
        min: -180,
        max: 180
    })
});

const registerTokenSchema = z.object({
    token: requiredTextSchema('Token'),
    deviceInfo: z.any().optional().nullable()
});

const sendNotificationSchema = z.object({
    title: requiredTextSchema('Title'),
    body: requiredTextSchema('Body')
});

function formatValidationError(error) {
    return {
        success: false,
        error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid request input.',
            details: error.issues.map((issue) => ({
                field: issue.path.length > 0 ? issue.path.join('.') : 'request',
                message: issue.message
            }))
        }
    };
}

function validate(source, target, schema) {
    return (req, res, next) => {
        const result = schema.safeParse(req[source]);

        if (!result.success) {
            return res.status(400).json(formatValidationError(result.error));
        }

        req[target] = result.data;
        return next();
    };
}

const validateBody = (schema) => validate('body', 'validatedBody', schema);
const validateParams = (schema) => validate('params', 'validatedParams', schema);
const validateQuery = (schema) => validate('query', 'validatedQuery', schema);

module.exports = {
    MAX_PASSENGERS,
    busLocationSchema,
    stationCountSchema,
    stationIdParamsSchema,
    weatherQuerySchema,
    dateQuerySchema,
    registerTokenSchema,
    sendNotificationSchema,
    validateBody,
    validateParams,
    validateQuery,
    formatValidationError
};
